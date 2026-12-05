/**
 * Games section: records, game search (Wikipedia + Wikidata, no key needed),
 * and the news feed. Games can always be added by hand too.
 */
import { get, list, put, relayText } from '../hub/db';

export type GameList = 'playing' | 'backlog' | 'wishlist' | 'completed';
export type Platform = 'steam' | 'ps5' | 'switch2';
export type BacklogReason = 'unplayed' | 'unfinished' | 'replay';

export interface Game {
  id: string;
  title: string;
  list: GameList;
  owned: Platform[];
  cover: string | null;
  released: string | null; // YYYY-MM-DD, null when unknown / TBA
  platformsOut: string[]; // platforms the game is released on
  favorite?: boolean;
  backlogReason?: BacklogReason;
  hype?: number; // 1–5, wishlist
  follow?: boolean;
  newsDetail?: 'all' | 'major';
  completedAt?: string | null; // YYYY-MM-DD
  /** Wikidata item of a game found by search (used to refresh its release date). */
  wikiId?: string;
  /** From the RAWG search used before December 2026 (no longer used). */
  rawgId?: number;
  steamAppId?: number | null;
  /** Room for linking Steam / PlayStation accounts later (not built). */
  accounts?: { steam?: string; psn?: string };
  addedAt: string;
  updatedAt: string;
  checkedAt?: string; // last release-date refresh
}

export interface SetupItem { id: string; text: string; tag: 'buy' | 'do' | 'someday'; done: boolean; createdAt: string }

export const LISTS: { v: GameList; label: string }[] = [
  { v: 'playing', label: 'Playing' },
  { v: 'backlog', label: 'Backlog' },
  { v: 'wishlist', label: 'Wishlist' },
  { v: 'completed', label: 'Completed' },
];
export const PLATFORMS: { v: Platform; label: string }[] = [
  { v: 'steam', label: 'Steam' },
  { v: 'ps5', label: 'PS5' },
  { v: 'switch2', label: 'Switch 2' },
];
export const REASONS: { v: BacklogReason; label: string }[] = [
  { v: 'unplayed', label: 'Never played' },
  { v: 'unfinished', label: 'Unfinished' },
  { v: 'replay', label: 'Replay' },
];

export const COL = 'games';
export const today = () => new Date().toISOString().slice(0, 10);

export async function saveGame(g: Game) {
  await put(COL, { ...g, updatedAt: new Date().toISOString() });
}

// ---------- game search: Wikipedia + Wikidata ----------
// Neither needs a key and both allow requests from the browser (origin=*).
// Wikipedia finds the game and its cover (the infobox image is usually the box
// art); Wikidata adds the release date, platforms and the Steam app id.

export interface Found { wikiId: string; title: string; cover: string | null; released: string | null; year: string | null; platformsOut: string[]; steamAppId: number | null }

const WP = 'https://en.wikipedia.org/w/api.php?format=json&origin=*';
const WD = 'https://www.wikidata.org/w/api.php?format=json&origin=*';

async function getJson(url: string): Promise<any> {
  let res: Response;
  try { res = await fetch(url); } catch { throw new Error('Could not reach Wikipedia. Check your connection.'); }
  if (!res.ok) throw new Error(`Wikipedia answered ${res.status}.`);
  return res.json();
}

/** Short names for common platforms; anything else uses its Wikidata label. */
const PLATFORM_NAMES: Record<string, string> = {
  Q1406: 'PC', Q63184502: 'PS5', Q5014725: 'PS4', Q10683: 'PS3', Q98973368: 'Xbox Series X|S', Q13361286: 'Xbox One',
  Q132020: 'Xbox 360', Q19610114: 'Switch', Q122761124: 'Switch 2', Q14116: 'macOS', Q388: 'Linux', Q94: 'Android', Q48493: 'iOS',
};
/** The owner's platforms first (Steam = PC), then the other current ones. */
const ORDER = ['PC', 'PS5', 'Switch 2', 'Switch', 'Xbox Series X|S', 'PS4', 'Xbox One'];
const rank = (p: string) => { const i = ORDER.indexOf(p); return i < 0 ? ORDER.length : i; };
const IS_GAME = /video game/i;
const NOT_A_GAME = /series|franchise|award|character|community|film|engine|company|developer|publisher|designer|composer|genre|console|soundtrack|convention|esports|tournament/i;

interface Facts { released: string | null; year: string | null; platformsOut: string[]; steamAppId: number | null }

/** Release date (earliest exact one), platforms and Steam id for Wikidata items. */
async function wikidataFacts(ids: string[]): Promise<Record<string, Facts>> {
  const out: Record<string, Facts> = {};
  if (!ids.length) return out;
  const data = await getJson(`${WD}&action=wbgetentities&props=claims&ids=${ids.slice(0, 50).join('|')}`);
  const unknown = new Set<string>();
  const raw: Record<string, { dates: { time: string; precision: number }[]; plats: string[]; steam: number | null }> = {};
  for (const [id, e] of Object.entries<any>(data.entities ?? {})) {
    const c = e.claims ?? {};
    const vals = (p: string) => (c[p] ?? []).filter((s: any) => s.rank !== 'deprecated').map((s: any) => s.mainsnak?.datavalue?.value).filter(Boolean);
    const plats = vals('P400').map((v: any) => v.id as string);
    plats.forEach((p: string) => { if (!PLATFORM_NAMES[p]) unknown.add(p); });
    const steam = Number(vals('P1733')[0]) || null;
    raw[id] = { dates: vals('P577'), plats, steam };
  }
  const labels: Record<string, string> = {};
  if (unknown.size) {
    try {
      const l = await getJson(`${WD}&action=wbgetentities&props=labels&languages=en&ids=${[...unknown].slice(0, 50).join('|')}`);
      for (const [id, e] of Object.entries<any>(l.entities ?? {})) if (e.labels?.en?.value) labels[id] = e.labels.en.value;
    } catch { /* platforms without names are left out */ }
  }
  for (const [id, r] of Object.entries(raw)) {
    const exact = r.dates.filter((d) => d.precision >= 11).map((d) => d.time.slice(1, 11)).sort();
    const years = r.dates.map((d) => d.time.slice(1, 5)).filter((y) => y !== '0000').sort();
    out[id] = {
      released: exact[0] ?? null,
      year: exact[0]?.slice(0, 4) ?? years[0] ?? null,
      platformsOut: [...new Set(r.plats.map((p) => PLATFORM_NAMES[p] ?? labels[p]).filter(Boolean))].sort((x, y) => rank(x) - rank(y)),
      steamAppId: r.steam,
    };
  }
  return out;
}

/** Search by name: games (and expansions) only, with cover, release date and platforms. */
export async function searchGames(q: string): Promise<Found[]> {
  const data = await getJson(`${WP}&action=query&generator=search&gsrsearch=${encodeURIComponent(`${q} video game`)}&gsrlimit=20`
    + '&prop=pageimages|description|pageprops&piprop=thumbnail&pithumbsize=400&pilicense=any&ppprop=wikibase_item');
  const pages = Object.values<any>(data.query?.pages ?? {})
    .sort((x, y) => x.index - y.index)
    .filter((p) => p.pageprops?.wikibase_item && IS_GAME.test(p.description ?? '') && !NOT_A_GAME.test(p.description ?? ''));
  const facts = await wikidataFacts(pages.map((p) => p.pageprops.wikibase_item)).catch(() => ({} as Record<string, Facts>));
  return pages.map((p) => {
    const id = p.pageprops.wikibase_item as string;
    const f = facts[id] ?? { released: null, year: null, platformsOut: [], steamAppId: null };
    return {
      wikiId: id,
      // "Doom (2016 video game)" → "Doom"
      title: String(p.title).replace(/\s*\((?:\d{4} )?video game\)$/i, ''),
      cover: p.thumbnail?.source ?? (f.steamAppId ? steamCover(f.steamAppId) : null),
      ...f,
    };
  });
}

/** Steam's own portrait cover, for games Wikipedia has no picture for. */
const steamCover = (appId: number) => `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}/library_600x900.jpg`;

/** Refreshes release dates of wishlisted games found by search, at most once a day. */
export async function refreshReleaseDates() {
  if (!navigator.onLine) return;
  const day = today();
  const due = (await list<Game>(COL)).filter((g) => g.list === 'wishlist' && g.wikiId && g.checkedAt !== day);
  if (!due.length) return;
  const facts = await wikidataFacts(due.map((g) => g.wikiId!));
  for (const g of due) {
    const f = facts[g.wikiId!];
    if (!f) continue;
    await put(COL, {
      ...g, released: f.released, platformsOut: f.platformsOut.length ? f.platformsOut : g.platformsOut,
      steamAppId: g.steamAppId ?? f.steamAppId, checkedAt: day,
    });
  }
}

// ---------- news ----------

export interface NewsItem { title: string; url: string; date: string; source: string; gameId: string; game: string; official: boolean }

const NEWS_TTL = 6 * 3600_000;
const DAYS = 45;

/** Minor items left out in "Major news only": patch notes, hotfixes, guides, deals, merchandise. */
const MINOR = /\b(patch(es)?|hotfix|hot-fix|bug ?fix(es)?|patch notes|maintenance|server status|known issues|guide|how to|tips|walkthrough|best (build|weapons?|settings)|deal|sale|discount|% off|cheapest|price drop|merch|figure|figuarts|replica|keycap|plush|statue|wallpaper|quiz|wordle)\b/i;
const isMinor = (title: string) => MINOR.test(title);

export function parseRss(xml: string): { title: string; url: string; date: string; source: string }[] {
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  return [...doc.querySelectorAll('item')].map((it) => {
    const link = it.querySelector('link')?.textContent ?? '';
    // Bing wraps the article address in a redirect; take the real one.
    let url = link;
    try { url = new URL(link).searchParams.get('url') ?? link; } catch { /* keep link */ }
    return {
      title: it.querySelector('title')?.textContent?.trim() ?? '',
      url,
      date: new Date(it.querySelector('pubDate')?.textContent ?? Date.now()).toISOString(),
      source: (it.getElementsByTagName('News:Source')[0]?.textContent ?? (() => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } })()).trim(),
    };
  }).filter((i) => i.title && i.url);
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
/** Ways a headline names the game: the full title, or the part after a colon or dash ("Silksong"). */
function nameKeys(title: string): string[] {
  const parts = [title, ...title.split(/:| - | – /).slice(1), title.split(/:| - | – /)[0]];
  return [...new Set(parts.map(norm).filter((k) => k.length >= 4))];
}

/** Words that, just before the game's name, mean the story is about something else ("delayed to avoid Silksong", "rated higher than Silksong"). */
const ASIDE_BEFORE = /(^| )(avoid|avoids|avoiding|avoided|than|like|unlike|inspired by|similar to|reminiscent of|fans of|rival|rivals|rivaling|rivalling|vs|versus|beat|beats|outsell|outsells|outsold|outselling|alongside|including|successor to|vein of|compete with|competing with|clash with|clashing with|takes on|take on|following in)$/;
/** Words that, just after the name, mean another game is compared to it ("a Silksong-like", "Silksong clone"). */
const ASIDE_AFTER = /^(like|clone|clones|killer|inspired|esque|style)( |$)/;

/**
 * Whether a press headline is about the game, not just mentioning it: at least
 * one mention of the name that is not right after words like "to avoid" or
 * "than", or right before "-like" or "clone".
 */
export function aboutGame(headline: string, keys: string[]): boolean {
  const h = norm(headline);
  const sorted = [...keys].sort((a, b) => b.length - a.length);
  for (const k of sorted) {
    for (let i = h.indexOf(k); i >= 0; i = h.indexOf(k, i + 1)) {
      const startOk = i === 0 || h[i - 1] === ' ';
      const end = i + k.length;
      if (!startOk || (end < h.length && h[end] !== ' ')) continue;
      let before = h.slice(0, i).trim();
      // "than Hollow Knight Silksong": strip other parts of the name before the context word
      for (let changed = true; changed;) {
        changed = false;
        for (const o of sorted) {
          if (before === o || before.endsWith(` ${o}`)) { before = before.slice(0, before.length - o.length).trim(); changed = true; }
        }
      }
      const after = h.slice(end).trim();
      if (!ASIDE_BEFORE.test(before) && !ASIDE_AFTER.test(after)) return true;
    }
  }
  return false;
}

async function newsFor(g: Game): Promise<NewsItem[]> {
  const out: NewsItem[] = [];
  const since = Date.now() - DAYS * 86400_000;
  // Official announcements from the game's Steam page.
  if (g.steamAppId) {
    try {
      const text = await relayText(`https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=${g.steamAppId}&count=15&maxlength=1&feeds=steam_community_announcements`);
      const data = JSON.parse(text);
      for (const n of data.appnews?.newsitems ?? []) {
        if ((n.tags ?? []).includes('patchnotes') && g.newsDetail === 'major') continue;
        out.push({ title: n.title, url: n.url, date: new Date(n.date * 1000).toISOString(), source: 'Steam', gameId: g.id, game: g.title, official: true });
      }
    } catch { /* fall through to the press */ }
  }
  // Press coverage from many sites, through Bing News.
  try {
    const xml = await relayText(`https://www.bing.com/news/search?q=${encodeURIComponent(`"${g.title}" game`)}&format=rss`);
    for (const n of parseRss(xml)) out.push({ ...n, gameId: g.id, game: g.title, official: false });
  } catch { /* nothing from the press this time */ }
  const seen = new Set<string>();
  const names = nameKeys(g.title);
  return out
    .filter((n) => new Date(n.date).getTime() >= since)
    .filter((n) => n.official || aboutGame(n.title, names))
    .filter((n) => g.newsDetail !== 'major' || !isMinor(n.title))
    .filter((n) => {
      const k = n.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 60);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
}

interface NewsCache { id: string; at: string; items: NewsItem[]; detail: string }

let refreshing: Promise<void> | null = null;

/** Fetches news for followed games whose cache is older than six hours. */
export function refreshNews(force = false): Promise<void> {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    if (!navigator.onLine) return;
    const games = (await list<Game>(COL)).filter((g) => g.follow);
    for (const g of games) {
      const c = await get<NewsCache>('cache:gamenews', g.id);
      const fresh = c && Date.now() - new Date(c.at).getTime() < NEWS_TTL && c.detail === (g.newsDetail ?? 'all');
      if (fresh && !force) continue;
      const items = await newsFor(g);
      await put('cache:gamenews', { id: g.id, at: new Date().toISOString(), items, detail: g.newsDetail ?? 'all' });
    }
  })().finally(() => { refreshing = null; });
  return refreshing;
}

export async function cachedNews(): Promise<{ items: NewsItem[]; at: string | null }> {
  const followed = new Set((await list<Game>(COL)).filter((g) => g.follow).map((g) => g.id));
  const caches = (await list<NewsCache>('cache:gamenews')).filter((c) => followed.has(c.id));
  // the check also runs here, so headlines cached before it existed are dropped too
  const items = caches.flatMap((c) => c.items).filter((n) => n.official || aboutGame(n.title, nameKeys(n.game))).sort((a, b) => b.date.localeCompare(a.date));
  const at = caches.map((c) => c.at).sort().pop() ?? null;
  return { items, at };
}

// ---------- calendar: DLC and updates for owned games ----------
// Steam's event list for a game (store.steampowered.com/events, read through the
// relay) has its updates and DLC with dates. Steam event types used: 13 regular
// update, 14 major update, 15 DLC release; small patches (12) are left out. Any
// announcement whose title names a day ("free for all players December 11") and
// is about DLC, an expansion or an update also counts, on that day.

export interface GameEvent { id: string; gameId: string; game: string; date: string; title: string; kind: 'dlc' | 'update'; url: string }
interface EventCache { id: string; at: string; items: GameEvent[] }

const EVENTS_TTL = 12 * 3600_000;
const KINDS: Record<number, GameEvent['kind']> = { 13: 'update', 14: 'update', 15: 'dlc' };
/** Announcements with a named day count when they are about something arriving. */
const ABOUT = /\b(dlc|expansion|update|season|chapter|content|add-?on|free|launch(es)?|release[sd]?|arriv(es|ing)|coming|available|out now)\b/i;
const DLC_WORDS = /\b(dlc|expansion|add-?on|content pack)\b/i;
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const DAY_RE = new RegExp(`\\b(${MONTHS.join('|')}|${MONTHS.map((m) => m.slice(0, 3)).join('|')})\\.? (\\d{1,2})(?:st|nd|rd|th)?(?:,? (\\d{4}))?\\b`, 'i');

/** A day named in a title ("December 11", "Dec 11th, 2026"), as the first such date on or after `from`. */
function dayIn(title: string, from: Date): string | null {
  const m = DAY_RE.exec(title);
  if (!m) return null;
  const month = MONTHS.findIndex((x) => x.startsWith(m[1].toLowerCase().slice(0, 3)));
  const day = Number(m[2]);
  if (month < 0 || day < 1 || day > 31) return null;
  let year = m[3] ? Number(m[3]) : from.getFullYear();
  if (!m[3] && new Date(year, month, day) < new Date(from.getFullYear(), from.getMonth(), from.getDate())) year++;
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

async function eventsFor(g: Game): Promise<GameEvent[]> {
  const text = await relayText(`https://store.steampowered.com/events/ajaxgetpartnereventspageable/?clan_accountid=0&appid=${g.steamAppId}&offset=0&count=40&l=english`);
  const data = JSON.parse(text);
  const out: GameEvent[] = [];
  for (const e of data.events ?? []) {
    const title = String(e.event_name ?? '').trim();
    const posted = new Date((e.rtime32_start_time ?? 0) * 1000);
    if (!title || !e.rtime32_start_time) continue;
    const named = dayIn(title, posted);
    let kind = KINDS[e.event_type as number];
    let date: string | null = null;
    if (kind) date = named ?? posted.toISOString().slice(0, 10);
    else if (named && ABOUT.test(title)) { kind = DLC_WORDS.test(title) ? 'dlc' : 'update'; date = named; }
    if (!kind || !date) continue;
    if (DLC_WORDS.test(title)) kind = 'dlc';
    out.push({
      id: `${g.id}:${e.gid ?? title}`, gameId: g.id, game: g.title, date, title, kind,
      url: e.gid ? `https://store.steampowered.com/news/app/${g.steamAppId}/view/${e.gid}` : `https://store.steampowered.com/app/${g.steamAppId}`,
    });
  }
  // One entry per game, day and kind (an announcement and the launch post often share a day).
  const seen = new Set<string>();
  return out.filter((e) => { const k = `${e.date}:${e.kind}`; if (seen.has(k)) return false; seen.add(k); return true; });
}

/** Games you own (every list but the wishlist) that are on Steam. */
const ownedOnSteam = (gs: Game[]) => gs.filter((g) => g.list !== 'wishlist' && g.steamAppId);

let refreshingEvents: Promise<void> | null = null;

/** Fetches DLC and update dates for owned Steam games, at most every 12 hours each. */
export function refreshEvents(): Promise<void> {
  if (refreshingEvents) return refreshingEvents;
  refreshingEvents = (async () => {
    if (!navigator.onLine) return;
    for (const g of ownedOnSteam(await list<Game>(COL))) {
      const c = await get<EventCache>('cache:gameevents', g.id);
      if (c && Date.now() - new Date(c.at).getTime() < EVENTS_TTL) continue;
      try {
        await put('cache:gameevents', { id: g.id, at: new Date().toISOString(), items: await eventsFor(g) });
      } catch { /* try again next time */ }
    }
  })().finally(() => { refreshingEvents = null; });
  return refreshingEvents;
}

/** Cached DLC and update dates for games still owned, from about four months ago onward. */
export async function cachedEvents(): Promise<GameEvent[]> {
  const owned = new Set(ownedOnSteam(await list<Game>(COL)).map((g) => g.id));
  const from = new Date(Date.now() - 120 * 86400_000).toISOString().slice(0, 10);
  return (await list<EventCache>('cache:gameevents'))
    .filter((c) => owned.has(c.id))
    .flatMap((c) => c.items)
    .filter((e) => e.date >= from)
    // Entries saved before Coming was folded into Update.
    .map((e) => ((e.kind as string) === 'coming' ? { ...e, kind: 'update' as const } : e))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Runs when the app opens: news for followed games, release dates, DLC and updates, quietly in the background. */
export function initGames() {
  window.setTimeout(() => {
    void refreshNews().catch(() => {});
    void refreshReleaseDates().catch(() => {});
    void refreshEvents().catch(() => {});
  }, 6000);
}
