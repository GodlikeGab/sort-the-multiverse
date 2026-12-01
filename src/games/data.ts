/**
 * Games section: records, the RAWG game database, and the news feed.
 *
 * RAWG (https://rawg.io/apidocs) supplies covers, platforms and release dates.
 * It needs a free personal API key, which the owner enters once in the app; it
 * is stored only on the device (the repository is public, so no key is built in).
 * Games can always be added by hand without it.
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
  platformsOut: string[]; // platforms the game is released on (from RAWG)
  favorite?: boolean;
  backlogReason?: BacklogReason;
  hype?: number; // 1–5, wishlist
  follow?: boolean;
  newsDetail?: 'all' | 'major';
  completedAt?: string | null; // YYYY-MM-DD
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

// ---------- RAWG ----------

export interface Found { rawgId: number; title: string; cover: string | null; released: string | null; platformsOut: string[] }

export async function rawgKey(): Promise<string | null> {
  return (await get<{ rawgKey?: string }>('gamesettings', 'main'))?.rawgKey?.trim() || null;
}

async function rawg(path: string, key: string): Promise<any> {
  const sep = path.includes('?') ? '&' : '?';
  let res: Response;
  try {
    res = await fetch(`https://api.rawg.io/api/${path}${sep}key=${encodeURIComponent(key)}`);
  } catch {
    throw new Error('Could not reach RAWG. Check your connection, or the key.');
  }
  if (res.status === 401) throw new Error('RAWG rejected the API key. Check it in Games → Library → Settings.');
  if (!res.ok) throw new Error(`RAWG answered ${res.status}.`);
  return res.json();
}

const toFound = (r: any): Found => ({
  rawgId: r.id,
  title: r.name,
  cover: r.background_image ?? null,
  released: r.tba ? null : (r.released ?? null),
  platformsOut: (r.platforms ?? []).map((p: any) => p.platform?.name).filter(Boolean),
});

export async function searchGames(q: string, key: string): Promise<Found[]> {
  const data = await rawg(`games?search=${encodeURIComponent(q)}&page_size=15`, key);
  return (data.results ?? []).map(toFound);
}

/** The game's Steam app id, from RAWG's store links (needed for official Steam news). */
export async function steamAppIdFor(rawgId: number, key: string): Promise<number | null> {
  try {
    const data = await rawg(`games/${rawgId}/stores`, key);
    for (const s of data.results ?? []) {
      const m = /store\.steampowered\.com\/app\/(\d+)/.exec(s.url ?? '');
      if (m) return Number(m[1]);
    }
  } catch { /* no Steam link */ }
  return null;
}

/** Refreshes release dates of wishlisted games, at most once a day each. */
export async function refreshReleaseDates() {
  const key = await rawgKey();
  if (!key || !navigator.onLine) return;
  const day = today();
  for (const g of await list<Game>(COL)) {
    if (g.list !== 'wishlist' || !g.rawgId || g.checkedAt === day) continue;
    try {
      const f = toFound(await rawg(`games/${g.rawgId}`, key));
      await put(COL, { ...g, released: f.released, platformsOut: f.platformsOut, cover: g.cover ?? f.cover, checkedAt: day });
    } catch { return; }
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
