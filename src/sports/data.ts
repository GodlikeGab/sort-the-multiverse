/**
 * Sports section: schedules, scores and news from ESPN's public JSON endpoints
 * (site.api.espn.com), which allow browser access, so no server is needed.
 * They are unofficial and undocumented, so their shape could change.
 */
import { get, put } from '../hub/db';

export interface Team { key: string; name: string; short: string; sport: string; league: 'nhl' | 'nfl' | 'nba'; abbr: string }

export const TEAMS: Team[] = [
  { key: 'sharks', name: 'San Jose Sharks', short: 'Sharks', sport: 'hockey', league: 'nhl', abbr: 'sj' },
  { key: 'bears', name: 'Chicago Bears', short: 'Bears', sport: 'football', league: 'nfl', abbr: 'chi' },
  { key: 'raptors', name: 'Toronto Raptors', short: 'Raptors', sport: 'basketball', league: 'nba', abbr: 'tor' },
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
  /** Every TV channel and streaming service ESPN lists (US listings only). */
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
    // National channels, plus our team's own local ones (the opponent's local channel is left out).
    channels: [...new Set<string>((c.broadcasts ?? [])
      .filter((b: any) => { const m = b.market?.type; return m !== 'Home' && m !== 'Away' ? true : (m === 'Home') === us.home; })
      .flatMap((b: any) => b.media?.shortName ? [b.media.shortName] : (b.names ?? [])).filter(Boolean))],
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

/** The channels you get (Teams → Your TV channels); a game shows only those. */
export interface SportSettings { id: string; channels: string[] }
export const SPORT_DEFAULTS: SportSettings = { id: 'main', channels: [] };

/** Runs when the app opens: refreshes the three teams in the background. */
export function initSports() {
  window.setTimeout(() => {
    if (!navigator.onLine) return;
    for (const t of TEAMS) { void schedule(t).catch(() => {}); void teamInfo(t).catch(() => {}); }
  }, 3000);
}
