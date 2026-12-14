/**
 * Sports section: schedules, scores and news from ESPN's public JSON endpoints
 * (site.api.espn.com), which allow browser access, so no server is needed.
 * They are unofficial and undocumented, so their shape could change.
 */
import { get, put, relayText } from '../../shared/db';

export interface Team {
  key: string; name: string; short: string; sport: string; league: 'nhl' | 'nfl' | 'nba'; abbr: string;
  /** Where the Canadian TV listings come from: the NHL's team code, or the team's nba.com page. */
  nhl?: string; nbaSlug?: string;
}

export const TEAMS: Team[] = [
  { key: 'sharks', name: 'San Jose Sharks', short: 'Sharks', sport: 'hockey', league: 'nhl', abbr: 'sj', nhl: 'SJS' },
  { key: 'bears', name: 'Chicago Bears', short: 'Bears', sport: 'football', league: 'nfl', abbr: 'chi' },
  { key: 'raptors', name: 'Toronto Raptors', short: 'Raptors', sport: 'basketball', league: 'nba', abbr: 'tor', nbaSlug: 'raptors' },
];
export const LEAGUES: { league: Team['league']; sport: string; label: string }[] = [
  { league: 'nhl', sport: 'hockey', label: 'NHL' },
  { league: 'nfl', sport: 'football', label: 'NFL' },
  { league: 'nba', sport: 'basketball', label: 'NBA' },
];

const BASE = 'https://site.api.espn.com/apis/site/v2/sports';
const scheduleUrl = (team: Team) => BASE + '/' + team.sport + '/' + team.league + '/teams/' + team.abbr + '/schedule';

/** Fetches through a small cache (not backed up): fresh copies at most every `ttl` ms. */
async function cached(url: string, ttl: number, force = false): Promise<any> {
  const c = await get<{ at: string; data: unknown }>('cache:sports', url);
  if (c && !force && Date.now() - new Date(c.at).getTime() < ttl) return c.data;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`ESPN answered ${res.status}`);
    const data = await res.json();
    await put('cache:sports', { id: url, at: new Date().toISOString(), data });
    return data;
  } catch (err) {
    if (c) return c.data; // offline: show the last copy
    throw err;
  }
}

export interface Side { abbr: string; name: string; logo: string | null; score: string | null; winner: boolean; home: boolean }
export interface Game {
  id: string; date: string; state: 'pre' | 'in' | 'post'; detail: string;
  /** Canadian TV channels showing the game (see canadaTv); empty when none are known. */
  channels: string[];
  /** The start time is not set yet (ESPN lists those at midnight). */
  tbd: boolean;
  us: Side; them: Side;
}

const scoreOf = (s: any): string | null => (s == null ? null : typeof s === 'object' ? (s.displayValue ?? String(s.value ?? '')) : String(s));

function toGame(e: any, team: Team): Game | null {
  const c = e.competitions?.[0];
  if (!c) return null;
  const sides: Side[] = (c.competitors ?? []).map((x: any) => ({
    abbr: (x.team?.abbreviation ?? '').toUpperCase(),
    name: x.team?.shortDisplayName ?? x.team?.displayName ?? '',
    logo: x.team?.logos?.[0]?.href ?? x.team?.logo ?? null,
    score: scoreOf(x.score),
    winner: !!x.winner,
    home: x.homeAway === 'home',
  }));
  const us = sides.find((s) => s.abbr.toLowerCase() === team.abbr) ?? sides[0];
  const them = sides.find((s) => s !== us) ?? sides[1];
  if (!us || !them) return null;
  return {
    id: e.id, date: e.date, state: c.status?.type?.state ?? 'pre',
    detail: c.status?.type?.shortDetail ?? c.status?.type?.detail ?? '',
    channels: [], // ESPN lists US channels only; Canadian ones are added from canadaTv
    tbd: c.timeValid === false,
    us, them,
  };
}

export interface TeamInfo { record: string | null; logo: string | null; color: string | null; standing: string | null }

/** Logo, record and standing. They come with the schedule: ESPN's team-details address does not allow browser access. */
export async function teamInfo(team: Team, force = false): Promise<TeamInfo> {
  const data = await cached(scheduleUrl(team), 10 * 60_000, force);
  const t = data.team ?? {};
  return {
    record: t.recordSummary ?? null,
    logo: t.logo ?? null,
    color: t.color ? `#${t.color}` : null,
    standing: t.standingSummary ?? null,
  };
}

export async function schedule(team: Team, force = false): Promise<Game[]> {
  const data = await cached(`${BASE}/${team.sport}/${team.league}/teams/${team.abbr}/schedule`, 10 * 60_000, force);
  return (data.events ?? []).map((e: any) => toGame(e, team)).filter(Boolean) as Game[];
}

/** Today's league scoreboard: the freshest source for a game in progress. */
export async function liveGame(team: Team, force = false): Promise<Game | null> {
  const data = await cached(`${BASE}/${team.sport}/${team.league}/scoreboard`, 60_000, force);
  for (const e of data.events ?? []) {
    const g = toGame(e, team);
    if (g && g.us.abbr.toLowerCase() === team.abbr) return g;
  }
  return null;
}

export interface Story { id: string; headline: string; description: string; url: string; date: string; type: string; image: string | null; teams: string[] }

const toStory = (a: any): Story => ({
  id: String(a.id ?? a.headline), headline: a.headline ?? '', description: a.description ?? '',
  url: a.links?.web?.href ?? '', date: a.published ?? a.lastModified ?? '', type: a.type ?? '', image: a.images?.[0]?.url ?? null,
  teams: (a.categories ?? []).filter((c: any) => c.type === 'team').map((c: any) => String(c.teamId ?? c.team?.id ?? '')),
});

/** Team news without videos: stories that name the team or its city. */
export async function teamNews(team: Team, teamId: string | null, force = false): Promise<Story[]> {
  if (!teamId) return [];
  const data = await cached(`${BASE}/${team.sport}/${team.league}/news?team=${teamId}&limit=25`, 30 * 60_000, force);
  // ESPN tags every team a league-wide piece mentions, so the team (or its city) must be named.
  const city = team.name.slice(0, -team.short.length).trim();
  const named = new RegExp(`\\b(${team.short}|${city})\\b`, 'i');
  return (data.articles ?? []).map(toStory).filter((s: Story) =>
    s.type !== 'Media' && s.url && (named.test(s.headline) || named.test(s.description)));
}

export async function teamId(team: Team): Promise<string | null> {
  const data = await cached(scheduleUrl(team), 10 * 60_000);
  return data.team?.id ?? null;
}

/** Breaking or major league news: ESPN's headline news, plus stories about trades, injuries, signings and the like. */
const MAJOR = /\b(trade[sd]?|trading|sign(s|ed)?|extension|contract|injur(y|ies|ed)|surgery|out (for|indefinitely)|torn|fired|hire[sd]?|suspend(ed|s)?|retire[sd]?|waive[sd]?|released|acquire[sd]?|deal|free agen(t|cy)|record|commissioner|lockout|dies|died)\b/i;
const NOT_MAJOR = /fantasy|odds|bets?|betting|power rankings|mock draft|picks|predictions|takes|quiz|ranking every/i;

export async function leagueNews(sport: string, league: string, force = false): Promise<Story[]> {
  const data = await cached(`${BASE}/${sport}/${league}/news?limit=40`, 30 * 60_000, force);
  return (data.articles ?? []).map(toStory).filter((s: Story) =>
    s.url && (s.type === 'HeadlineNews' || (s.type === 'Story' && MAJOR.test(s.headline) && !NOT_MAJOR.test(s.headline))));
}

/* ---------- Canadian TV listings ----------
   The owner lives in Quebec, and ESPN lists only US channels. The NHL's own schedule
   (api-web.nhle.com) gives every Canadian broadcast per game (national and regional, with
   network codes), and a team's nba.com schedule page carries the NBA's broadcaster data
   (TSN or Sportsnet for the Raptors). Neither allows browser access, so both go through the
   relay. No source lists Canadian NFL broadcasts, so Bears games get none. */

/** NHL network codes → the channel names shown in the app. */
const NHL_NAMES: Record<string, string> = {
  SN: 'Sportsnet', SN1: 'Sportsnet One', SN360: 'Sportsnet 360', 'SN+': 'Sportsnet+', SNE: 'Sportsnet East',
  SNO: 'Sportsnet Ontario', SNW: 'Sportsnet West', SNP: 'Sportsnet Pacific', TVAS: 'TVA Sports', TVAS2: 'TVA Sports 2',
  TVAS3: 'TVA Sports 3', RDS: 'RDS', RDS2: 'RDS 2', RDSI: 'RDS Info', CBC: 'CBC', CITY: 'Citytv', Prime: 'Prime Video',
};
/** Every Canadian channel offered in the picker, even before a game on it is listed. */
export const CA_CHANNELS = ['Sportsnet', 'Sportsnet East', 'Sportsnet Ontario', 'Sportsnet West', 'Sportsnet Pacific',
  'Sportsnet One', 'Sportsnet 360', 'Sportsnet+', 'TSN', 'TSN1', 'TSN2', 'TSN3', 'TSN4', 'TSN5', 'RDS', 'RDS 2', 'TVA Sports', 'TVA Sports 2', 'CBC', 'Citytv',
  'Prime Video', 'NBA TV Canada'];
const nbaName = (s: string) => (/^TSN\//.test(s) ? 'TSN' : /^SN\//.test(s) ? 'Sportsnet' : s);
const CANADIAN = /\b(TSN\d?|Sportsnet|RDS|TVA|CBC|Citytv|Canada)\b/;

interface TvSlot { t: number; ch: string[] }

async function fetchCanadaTv(team: Team): Promise<TvSlot[]> {
  if (team.nhl) {
    const d = JSON.parse(await relayText(`https://api-web.nhle.com/v1/club-schedule-season/${team.nhl}/now`));
    return (d.games ?? []).map((g: any) => ({
      t: Date.parse(g.startTimeUTC),
      ch: [...new Set<string>((g.tvBroadcasts ?? []).filter((b: any) => b.countryCode === 'CA')
        .sort((a: any, b: any) => (a.sequenceNumber ?? 0) - (b.sequenceNumber ?? 0))
        .map((b: any) => NHL_NAMES[String(b.network).trim()] ?? String(b.network).trim()))],
    }));
  }
  if (team.nbaSlug) {
    const html = await relayText(`https://www.nba.com/${team.nbaSlug}/schedule`, 'html');
    const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    if (!m) throw new Error('nba.com schedule not readable');
    const games: any[] = JSON.parse(m[1]).props?.pageProps?.scheduleData?.schedule ?? [];
    const code = team.abbr.toUpperCase();
    return games.map((g) => {
      const side = g.homeTeam?.teamTricode === code ? 'home' : 'away';
      const b = g.broadcasters ?? {};
      const list: any[] = [...(b.nationalBroadcasters ?? []), ...(b[`${side}TvBroadcasters`] ?? [])];
      return {
        t: Date.parse(g.gameTimeUTC ?? g.gameDateUTC),
        ch: [...new Set(list.filter((x) => x.broadcasterMedia !== 'radio').map((x) => nbaName(String(x.broadcasterDisplay))).filter((n) => CANADIAN.test(n)))],
      };
    });
  }
  return [];
}

/** Canadian channels per game time, cached 12 hours (offline: the last copy). */
export async function canadaTv(team: Team): Promise<TvSlot[]> {
  if (!team.nhl && !team.nbaSlug) return [];
  const id = `tvca:${team.key}`;
  const c = await get<{ at: string; data: TvSlot[] }>('cache:sports', id);
  if (c && Date.now() - new Date(c.at).getTime() < 12 * 3600_000) return c.data;
  try {
    const data = await fetchCanadaTv(team);
    await put('cache:sports', { id, at: new Date().toISOString(), data });
    return data;
  } catch (err) {
    if (c) return c.data;
    throw err;
  }
}

/** NFL prime-time games (kickoff 7 PM Eastern or later: Thursday, Sunday and Monday nights,
    late-season Saturday nights) are usually on RDS or RDS 2, as the owner knows from experience;
    no listing source exists, so this is a rule, shown as such on the badge. */
export const RDS_PRIME = 'RDS / RDS 2';
function nflPrimeTime(g: Game): boolean {
  if (g.tbd) return false;
  const h = Number(new Date(g.date).toLocaleString('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' }));
  return h >= 19;
}
/** Does one of your channels carry this channel name? ("RDS / RDS 2" counts for either.) */
export const youGet = (channel: string, mine: string[]) => channel.split(' / ').some((c) => mine.includes(c));

/** The Canadian channels of one ESPN game: the listing that starts within a few hours of it
    (NFL: the prime-time rule). */
export function withTv(g: Game, tv: TvSlot[], team: Team): Game {
  if (team.league === 'nfl') return nflPrimeTime(g) ? { ...g, channels: [RDS_PRIME] } : g;
  const t = Date.parse(g.date);
  const slot = tv.find((s) => Math.abs(s.t - t) < 6 * 3600_000);
  return slot ? { ...g, channels: slot.ch } : g;
}

/** The channels you get (Teams → Your TV channels); a game shows only those. `channels` held
    US names from the first version and is no longer read. */
export interface SportSettings { id: string; tv: string[]; tvV?: number; channels?: string[] }
/** What the owner listed from their TV package in Sherbrooke (December 2026). */
const OWNER_TV = ['Sportsnet', 'Sportsnet East', 'Sportsnet Ontario', 'Sportsnet West', 'Sportsnet Pacific', 'Sportsnet One',
  'TSN', 'TSN1', 'TSN2', 'TSN3', 'TSN4', 'TSN5', 'RDS', 'RDS 2', 'TVA Sports', 'TVA Sports 2', 'Prime Video'];
// No tvV here: useDoc merges defaults into the stored doc, which would mark old choices as current.
export const SPORT_DEFAULTS: SportSettings = { id: 'main', tv: OWNER_TV };
/** The channels in effect. A choice saved before the full list (no `tvV: 2`) gets the owner's
    list added, computed here rather than written, so an empty app never gains data to upload. */
export const myTv = (s: SportSettings): string[] => (s.tvV === 2 ? s.tv : [...new Set([...s.tv, ...OWNER_TV])]);

/** Runs when the app opens: refreshes the three teams in the background. */
export function initSports() {
  window.setTimeout(() => {
    if (!navigator.onLine) return;
    for (const t of TEAMS) { void schedule(t).catch(() => {}); void teamInfo(t).catch(() => {}); }
  }, 3000);
}
