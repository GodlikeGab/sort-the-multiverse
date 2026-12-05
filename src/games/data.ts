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

function parseRss(xml: string): { title: string; url: string; date: string; source: string }[] {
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
  return out
    .filter((n) => new Date(n.date).getTime() >= since)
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
  const items = caches.flatMap((c) => c.items).sort((a, b) => b.date.localeCompare(a.date));
  const at = caches.map((c) => c.at).sort().pop() ?? null;
  return { items, at };
}

/** Runs when the app opens: news for followed games and release dates, quietly in the background. */
export function initGames() {
  window.setTimeout(() => {
    void refreshNews().catch(() => {});
    void refreshReleaseDates().catch(() => {});
  }, 6000);
}
