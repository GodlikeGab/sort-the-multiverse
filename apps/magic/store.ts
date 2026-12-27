/**
 * All app data, stored on this device in IndexedDB. Nothing leaves the phone
 * except the search requests sent to Scryfall.
 *
 * Stores:
 *   projects  one record per project (settings, rounds, cached progress)
 *   cards     every card a search has returned, by Scryfall oracle id
 *   rc        "round cards": one record per card per round, with its decision
 *   log       every decision change, so undo is unlimited and exact
 *   (bad, a list retired in December 2026, stays in the database, empty)
 */
import type {
  PrintingPick,
  Card, Decision, NewProject, Project, ProjectState, RoundInfo, SortKey,
} from './api';
import { CATEGORIES, categoryOf, categoryRank } from './cards';
import { expectLess } from '../../shared/autosave';
import { localDay } from '../../shared/day';
import { streakOf, type Streak } from './streak';
import { list } from '../../shared/db';
import { DECKS, type OwnDeck } from './decks';
import { OWNED, type Owned } from './owned';
import { bare, matcher } from '../../shared/find';
import { banKey, banList, unbannedNames } from './news';
import {
  fetchByOracleIds, fetchPricesById, fetchPrintings, isRealCard, isRealStoredCard, searchAll, searchFirstPage, toCard,
  type Printing,
} from './scryfall';

/** Every deck is exactly 100 cards. Basic lands are added outside the app, in whatever slots are left. */
const DECK_SIZE = 100;
/** The daily goal: this many new decisions in a day (one shuffle batch). */
export const DAILY_GOAL = 100;
/**
 * Fresh start (owner request, December 2026, a New Year motivator): goal days count from
 * Monday, January 4, 2027, the first full week of 2027. Today's count still runs before then.
 */
export const GOAL_FROM = '2027-01-04';

import {
  fail, getDb, notifyChange, now, onRestore, steady,
  type LogRec, type ProjectRec, type Rc,
} from '../../shared/store';
export { notifyChange } from '../../shared/store';

// ---------- in-memory view of rounds (kept in step with the database) ----------

interface RoundMem { items: Rc[]; byId: Map<string, Rc> }
const roundCache = new Map<string, RoundMem>();

async function loadRound(pid: number, round: number): Promise<RoundMem> {
  const key = `${pid}:${round}`;
  let mem = roundCache.get(key);
  if (!mem) {
    const db = await getDb();
    const items = (await db.getAll('rc', IDBKeyRange.bound([pid, round], [pid, round, []]))) as Rc[];
    items.sort((a, b) => a.pos - b.pos);
    mem = { items, byId: new Map(items.map((i) => [i.cardId, i])) };
    if (roundCache.size >= 4) roundCache.delete(roundCache.keys().next().value!);
    roundCache.set(key, mem);
  }
  return mem;
}
const dropCache = (pid: number) => {
  for (const k of [...roundCache.keys()]) if (k.startsWith(`${pid}:`)) roundCache.delete(k);
};

/**
 * Changes wait for each other, so two made at the same moment (a swipe and the page behind it, two
 * quick picks, a check that has just found new cards) cannot undo one another. And what is read waits
 * for the changes asked for before it (`caughtUp`): a land changed, then the list copied. A job in the
 * line must therefore not call the `api` itself: it would wait for itself.
 */
let line: Promise<unknown> = Promise.resolve();
let under = 0; // changes asked for and not saved yet
function inLine<T>(job: () => Promise<T>): Promise<T> {
  under++;
  const done = line.then(job);
  line = done.catch(() => {}).then(() => { under--; });
  return done;
}
/** Until those are saved, but never for long: should the phone's storage hang, its pages still open. */
const caughtUp = () => Promise.race([line, new Promise((ok) => setTimeout(ok, 1500))]);

async function getRec(id: number | string): Promise<ProjectRec> {
  // An address with something else than a number in it is a project that isn't there, not a fault.
  const n = Number(id);
  const p = Number.isFinite(n) ? ((await (await getDb()).get('projects', n)) as ProjectRec | undefined) : undefined;
  return p ?? fail('This project isn’t here any more');
}
async function getReady(id: number | string) {
  const p = await getRec(id);
  if (p.status !== 'ready') fail('The cards of this project aren’t downloaded yet');
  return p;
}

function counts(items: Rc[]) {
  const c = { pool: items.length, keep: 0, cut: 0, maybe: 0, undecided: 0 };
  for (const i of items) c[i.d ?? 'undecided']++;
  return c;
}

/** Today's count and this week of the daily goal, Monday to Sunday (owner, December 2026: like the Health app's week). */
function dailyState(p: ProjectRec): Pick<ProjectState, 'today' | 'week' | 'days'> {
  const day = localDay();
  const n = p.daily?.date === day ? p.daily.n : 0;
  const met = new Set(p.goalDays ?? []);
  const mon = new Date();
  mon.setHours(12, 0, 0, 0);
  mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  // The last two weeks, today last; a day before the count was kept shows as 0.
  const noon = new Date();
  noon.setHours(12, 0, 0, 0);
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = localDay(new Date(noon.getTime() - (13 - i) * 86400_000));
    return { date: d, n: d === day ? n : p.byDay?.[d] ?? 0 };
  });
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = localDay(new Date(mon.getTime() + i * 86400_000));
    return { date: d, done: d >= GOAL_FROM && met.has(d) };
  });
  return { today: { n, goal: DAILY_GOAL, done: met.has(day) || n >= DAILY_GOAL }, week, days };
}

/** Counts a new decision (or takes one back) toward today's goal. */
function countToday(p: ProjectRec, delta: number) {
  const day = localDay();
  const n = Math.max(0, (p.daily?.date === day ? p.daily.n : 0) + delta);
  p.daily = { date: day, n };
  p.byDay = Object.fromEntries(Object.entries({ ...p.byDay, [day]: n }).sort(([a], [b]) => a.localeCompare(b)).slice(-60));
  if (n >= DAILY_GOAL && day >= GOAL_FROM && !(p.goalDays ?? []).includes(day)) p.goalDays = [...(p.goalDays ?? []), day].slice(-1500); // years of them: the longest streak is counted from these
}

/** The places in a deck beside its commander. */
const roomOf = (p: ProjectRec) => DECK_SIZE - (p.commanderId ? 1 : 0);

/** Everything the UI shows about where a project stands. */
function computeState(p: ProjectRec, items: Rc[]): ProjectState {
  const c = counts(items);
  const byType: ProjectState['byType'] = {};
  let newCount = 0;
  for (const i of items) {
    if (!i.d && i.newAt) newCount++;
    const t = (byType[i.cat ?? 'Other'] ??= { total: 0, reviewed: 0 });
    t.total++;
    if (i.d) t.reviewed++;
  }
  // Progress of the daily-shuffle batch. A card counts as done once it is decided in
  // either mode, or gone from the pool.
  let session: ProjectState['session'] = null;
  if (p.session && p.session.round === p.currentRound && p.session.ids.length) {
    const ids = new Set(p.session.ids);
    let open = 0;
    for (const i of items) {
      if (ids.has(i.cardId) && !i.d) open++;
    }
    session = { done: ids.size - open, size: ids.size };
  }
  const room = roomOf(p) - (p.lands ?? 0); // the most other cards the deck can hold beside its basic lands
  const total = c.pool;
  const reviewed = c.keep + c.cut + c.maybe;
  const resolved = c.undecided === 0 && c.maybe === 0;
  // Ready: the round is fully decided and the kept cards fit in the deck. Slots left
  // open are for basic lands. (A fresh round whose whole pool already fits also counts.)
  const freshFit = reviewed === 0 && p.currentRound > 1 && total <= room;
  return {
    round: p.currentRound, total, reviewed, remaining: c.undecided,
    keep: c.keep, cut: c.cut, maybe: c.maybe,
    resolved,
    complete: total > 0 && ((resolved && c.keep > 0 && c.keep <= room) || freshFit),
    deckFromPool: freshFit,
    newCount,
    session,
    ...dailyState(p),
    byType,
  };
}

async function freshState(p: ProjectRec): Promise<ProjectState | null> {
  if (p.status !== 'ready') return null;
  return computeState(p, (await loadRound(p.id, p.currentRound)).items);
}

/** The first project in the priority order: the only one with the daily goal. */
async function topProjectId(): Promise<number | null> {
  const recs = (await (await getDb()).getAll('projects')) as ProjectRec[];
  return recs.sort(byPriority)[0]?.id ?? null;
}

async function toProject(p: ProjectRec, state: ProjectState | null, top?: number | null): Promise<Project> {
  const db = await getDb();
  const topId = top === undefined ? await topProjectId() : top;
  return {
    id: p.id, name: p.name, query: p.query, builder: p.builder, format: p.format,
    commander: p.commanderId ? ((await db.get('cards', p.commanderId)) as Card) ?? null : null,
    sort: p.sort, status: p.status, load: p.load,
    createdAt: p.createdAt, lastActivityAt: p.lastActivityAt,
    scannedAt: p.scannedAt ?? null, lastAdded: p.lastAdded ?? null, bansKey: p.bansKey ?? null,
    // The daily goal is always worked out afresh: a cached state may be from an older
    // version (no daily fields) or from another day.
    priority: p.priority ?? 0, art: p.art ?? null, lands: p.lands ?? 0, room: roomOf(p), dailyGoal: p.id === topId, state: state && { ...state, ...dailyState(p) },
  };
}

export interface Held { project: number; projectName: string; cardId: string; name: string }
async function getCards(ids: string[]): Promise<Card[]> {
  const db = await getDb();
  const tx = db.transaction('cards');
  const cards = await Promise.all(ids.map((id) => tx.store.get(id) as Promise<Card | undefined>));
  return cards.filter((c): c is Card => !!c);
}

function shuffle<T>(a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
}

/** Runs the saved search on Scryfall (all pages) and stores it as round 1. */
async function downloadProject(id: number) {
  const db = await getDb();
  // Keep the screen on: a phone that sleeps mid-download would interrupt it.
  const lock = await (navigator as any).wakeLock?.request('screen').catch(() => null);
  try {
    const p = await getRec(id);
    let lastTotal = 0;
    const raw = await searchAll(p.query, p.sort, (fetched, total) => {
      lastTotal = total;
      // Read and write in one transaction so a late progress update can never
      // overwrite the finished project.
      const ptx = db.transaction('projects', 'readwrite');
      void ptx.store.get(id).then((cur: ProjectRec | undefined) => {
        if (cur && cur.status === 'loading') void ptx.store.put({ ...cur, load: { fetched, total, error: null } });
      });
      void ptx.done.catch(() => {});
    });
    if (!raw.length) fail('The search returned no cards.');
    const seen = new Set<string>();
    const real = raw.filter(isRealCard); // no tokens, emblems or pack inserts
    const cards = real.map(toCard).filter((c) => !seen.has(c.id) && seen.add(c.id));
    if (p.sort === 'random') shuffle(cards);
    if (p.sort === 'type') {
      // Scryfall returned them A–Z; a stable sort by category keeps that order inside each type.
      const rank = new Map(cards.map((c) => [c.id, categoryRank(categoryOf(c.typeLine))]));
      cards.sort((a, b) => rank.get(a.id)! - rank.get(b.id)!);
    }
    // Guard against cards silently going missing: every card Scryfall counted must be saved.
    const reported = (lastTotal || raw.length) - (raw.length - real.length);
    const warning =
      cards.length !== reported || cards.some((c) => !c.name)
        ? `Scryfall reported ${reported} cards but ${cards.length} were saved. Retry the download if this looks wrong.`
        : null;

    const tx = db.transaction(['projects', 'cards', 'rc', 'log'], 'readwrite');
    const cur = (await tx.objectStore('projects').get(id)) as ProjectRec | undefined;
    if (!cur) return void tx.abort(); // deleted while downloading
    void tx.objectStore('rc').delete(IDBKeyRange.bound([id], [id, []]));
    const rcs: Rc[] = cards.map((c, pos) => ({ pid: id, round: 1, cardId: c.id, name: c.name, cat: categoryOf(c.typeLine), pos, d: null }));
    for (const c of cards) void tx.objectStore('cards').put(c);
    for (const r of rcs) void tx.objectStore('rc').put(r);
    const next: ProjectRec = {
      ...cur, status: 'ready', currentRound: 1,
      load: { fetched: cards.length, total: reported, error: null, warning },
      rounds: [{ number: 1, status: 'active', startedAt: now(), closedAt: null }],
      state: null,
    };
    next.state = computeState(next, rcs);
    void tx.objectStore('projects').put(next);
    await tx.done;
    dropCache(id);
    notifyChange();
    // Previews of unreleased sets are not "legal" yet, so the search above missed them: fetch those too.
    void api.scanNewCards(id).catch(() => {});
  } catch (err) {
    const cur = (await db.get('projects', id)) as ProjectRec | undefined;
    if (cur) {
      await db.put('projects', {
        ...cur, status: 'error',
        load: { ...cur.load, error: err instanceof Error ? err.message : String(err) },
      });
    }
  } finally {
    void lock?.release?.().catch(() => {});
  }
}
/** A project with its numbers worked out afresh. */
async function projectNow(id: number | string): Promise<Project> {
  const p = await getRec(id);
  const state = await freshState(p);
  if (state && JSON.stringify(state) !== JSON.stringify(p.state)) {
    // Read and saved in one step: a decision being saved at this moment keeps its count.
    const tx = (await getDb()).transaction('projects', 'readwrite');
    const cur = (await tx.store.get(p.id)) as ProjectRec | undefined;
    if (cur) void tx.store.put({ ...cur, state });
    await tx.done;
  }
  return toProject(p, state);
}
/**
 * Removes tokens and other non-cards that a new-card check added to a project
 * (only cards carrying `newAt` are considered), together with their undo-log
 * entries. Returns how many were removed.
 */
export async function purgeNonCards(pid: number): Promise<number> {
  const db = await getDb();
  const p = (await db.get('projects', pid)) as ProjectRec | undefined;
  if (!p || p.status !== 'ready') return 0;
  const added = ((await db.getAll('rc', IDBKeyRange.bound([pid], [pid, []]))) as Rc[]).filter((r) => r.newAt);
  if (!added.length) return 0;
  const types = new Map((await getCards([...new Set(added.map((r) => r.cardId))])).map((c) => [c.id, c.typeLine]));
  const junk = added.filter((r) => !isRealStoredCard(types.get(r.cardId)));
  if (!junk.length) return 0;
  const ids = new Set(junk.map((r) => r.cardId));
  const names = new Set(junk.map((r) => r.name));

  const tx = db.transaction(['projects', 'rc', 'log'], 'readwrite');
  for (const r of junk) void tx.objectStore('rc').delete([r.pid, r.round, r.cardId]);
  let cur = await tx.objectStore('log').index('pr').openCursor(IDBKeyRange.bound([pid, 0], [pid, Infinity]));
  while (cur) {
    if (ids.has((cur.value as LogRec).cardId)) void cur.delete();
    cur = await cur.continue();
  }
  const q = (await tx.objectStore('projects').get(pid)) as ProjectRec | undefined;
  if (q?.lastAdded) {
    const kept = q.lastAdded.names.filter((n) => !names.has(n));
    const count = q.lastAdded.count - (q.lastAdded.names.length - kept.length);
    q.lastAdded = count > 0 ? { ...q.lastAdded, names: kept, count } : null;
    void tx.objectStore('projects').put(q);
  }
  await tx.done;

  dropCache(pid);
  await projectNow(pid); // its numbers, worked out again without them
  notifyChange();
  window.dispatchEvent(new Event('stm:projects'));
  return junk.length;
}

/** Runs the clean-up for every project. */
export async function purgeNonCardsEverywhere() {
  for (const key of (await (await getDb()).getAllKeys('projects')) as number[]) await purgeNonCards(key);
}

/** By card type, then by name. */
const byType = (a: Rc, b: Rc) => categoryRank(a.cat) - categoryRank(b.cat) || a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });

/** The finished deck: commander first, then kept cards by card type and name. */
async function deckOf(p: ProjectRec) {
  const { items } = await loadRound(p.id, p.currentRound);
  const s = computeState(p, items);
  const kept = items
    .filter((i) => (s.deckFromPool ? true : i.d === 'keep'))
    .sort(byType);
  return { s, kept, ids: [...(p.commanderId ? [p.commanderId] : []), ...kept.map((i) => i.cardId)] };
}

/** The basic land of each color, and the one of none. */
export const BASICS: Record<string, string> = { W: 'Plains', U: 'Island', B: 'Swamp', R: 'Mountain', G: 'Forest', C: 'Wastes' };
const LAND_NAMES = new Set(Object.values(BASICS));
/** The places a deck still has, shared among its basic lands by how often its cards ask for each color. */
export function shareLands(colors: string[], costs: (string | null)[], places: number): Record<string, number> {
  const asked = new Map(colors.map((c) => [c, 0]));
  for (const cost of costs) {
    for (const [, sign] of (cost ?? '').matchAll(/\{([^}]+)\}/g)) {
      const mine = sign.split('/').filter((c) => asked.has(c));
      for (const c of mine) asked.set(c, asked.get(c)! + 1 / mine.length);
    }
  }
  const sum = [...asked.values()].reduce((a, b) => a + b, 0);
  const exact = colors.map((c) => ({ c, x: (places * (sum ? asked.get(c)! : 1)) / (sum || colors.length) }));
  const out = new Map(exact.map(({ c, x }) => [c, Math.floor(x)]));
  // What rounding down left over goes where it took the most away.
  const over = places - [...out.values()].reduce((a, b) => a + b, 0);
  for (const { c } of exact.sort((a, b) => (b.x % 1) - (a.x % 1)).slice(0, over)) out.set(c, out.get(c)! + 1);
  return Object.fromEntries(colors.map((c) => [BASICS[c], out.get(c)!]));
}
/**
 * The basic lands of a finished deck: the ones you set, else as many as it has places left. A deck
 * that is not finished has none yet. No colors at all: its cards are not back on this phone yet
 * (a restored backup), so nobody can say.
 */
async function landsOf(p: ProjectRec, s: ProjectState, kept: Rc[]): Promise<{ colors: string[]; lands: Record<string, number>; own: boolean; places: number }> {
  const known = (await getCards([...(p.commanderId ? [p.commanderId] : []), ...kept.map((i) => i.cardId)])).filter((c) => !c.waiting);
  const lead = known.find((c) => c.id === p.commanderId);
  const yours = s.complete ? Object.entries(p.basics ?? {}).filter(([name]) => LAND_NAMES.has(name)) : [];
  const used = new Set([...(lead ? [lead] : known).flatMap((c) => c.colorIdentity ?? []), ...Object.keys(BASICS).filter((c) => yours.some(([name]) => name === BASICS[c]))]);
  const colors = Object.keys(BASICS).filter((c) => used.has(c));
  if (!colors.length && known.length) colors.push('C');
  const places = Math.max(0, roomOf(p) - kept.length);
  const lands = yours.length ? Object.fromEntries(yours) : s.complete && colors.length ? shareLands(colors, known.map((c) => c.manaCost), places) : {};
  return { colors, lands, own: yours.length > 0, places };
}

/** The lists of a round, each with the card decided last in front; what no note was kept of (an old backup) follows by type and name, what is left lies in its own order. */
async function pilesOf(p: ProjectRec, round: number): Promise<Record<Decision | 'undecided', Rc[]>> {
  const { items } = await loadRound(p.id, round);
  const log = (await (await getDb()).getAllFromIndex('log', 'pr', IDBKeyRange.only([p.id, round]))) as LogRec[];
  const turn = new Map(log.map((l, i) => [l.cardId, i + 1]));
  const out: Record<Decision | 'undecided', Rc[]> = { keep: [], maybe: [], cut: [], undecided: [] };
  for (const i of items) out[i.d ?? 'undecided'].push(i);
  for (const d of ['keep', 'maybe', 'cut'] as Decision[]) out[d].sort((a, b) => (turn.get(b.cardId) ?? 0) - (turn.get(a.cardId) ?? 0) || byType(a, b));
  out.undecided.sort((a, b) => a.pos - b.pos);
  return out;
}

/** The last part of a check: the cards it found that are new to the pool join the current round, undecided. */
async function addFound(id: number | string, found: Card[], bansKey: string | null): Promise<{ p: ProjectRec; fresh: number; names: string[] }> {
  // Remove anything an earlier check added that is not a real card.
  await purgeNonCards(Number(id));
  // The download took a while: read the project again, it may have moved on.
  const p = await getReady(id);
  const first = await loadRound(p.id, 1);
  const mem = await loadRound(p.id, p.currentRound);
  const inPool = (cid: string) => first.byId.has(cid) || mem.byId.has(cid);
  const fresh = found.filter((c) => !inPool(c.id) && c.id !== p.commanderId);
  const t = now();
  const db = await getDb();

  // Random order: new cards come up next. Any other order: they are slotted in below.
  const todo = mem.items.filter((i) => !i.d);
  let pos = p.sort === 'random'
    ? (todo.length ? Math.min(...todo.map((i) => i.pos)) : 0) - fresh.length
    : mem.items.reduce((m, i) => Math.max(m, i.pos), -1) + 1;
  const recs: Rc[] = fresh.map((c) => ({
    pid: p.id, round: p.currentRound, cardId: c.id, name: c.name, cat: categoryOf(c.typeLine), pos: pos++, d: null, newAt: t,
  }));
  const before = mem.items.length;
  const tx = db.transaction(['cards', 'rc'], 'readwrite');
  // A card already here keeps the picture you know: a special reprint must not take its place. Brought
  // up to date are the same printing, and a preview a check added lately (its final text and a better
  // picture come later).
  const store = tx.objectStore('cards');
  const printing = (c: Card) => c.scryfallUri?.split('?')[0];
  const preview = (cid: string) => Date.now() - Date.parse((mem.byId.get(cid) ?? first.byId.get(cid))?.newAt ?? '1970-01-01') < 120 * 86400_000;
  const wanted = found.filter((c) => inPool(c.id) || fresh.includes(c));
  const had = await Promise.all(wanted.map((c) => store.get(c.id) as Promise<Card | undefined>));
  wanted.forEach((c, i) => { const h = had[i]; if (!h?.images.normal || printing(h) === printing(c) || preview(c.id)) void store.put(c); });
  for (const r of recs) void tx.objectStore('rc').put(r);
  await tx.done;
  for (const r of recs) {
    mem.items.push(r);
    mem.byId.set(r.cardId, r);
  }
  mem.items.sort((a, b) => a.pos - b.pos);
  // Guard against cards silently going missing: the pool must have grown by exactly that many.
  if (mem.items.length !== before + fresh.length) {
    dropCache(p.id);
    fail('The new cards were not all saved. Check again.');
  }

  const names = fresh.map((c) => c.name).sort((a, b) => a.localeCompare(b));
  const unb = await unbannedNames();
  const unbanned = names.filter((n) => unb.has(n));
  // Unbanned cards first, so they are never cut from the 30 names shown.
  const shown = [...unbanned, ...names.filter((n) => !unb.has(n))].slice(0, 30);
  // Read once more as it is saved: a card decided meanwhile has moved today's count.
  const ptx = db.transaction('projects', 'readwrite');
  const q = (await ptx.store.get(p.id)) as ProjectRec | undefined;
  if (!q) return { p, fresh: 0, names: [] }; // deleted while it was checked
  q.scannedAt = t;
  if (bansKey) q.bansKey = bansKey;
  if (fresh.length) q.lastAdded = { at: t, count: fresh.length, names: shown, ...(unbanned.length ? { unbanned } : {}) };
  q.state = computeState(q, mem.items);
  void ptx.store.put(q);
  await ptx.done;
  return { p, fresh: fresh.length, names };
}

/** A card's printings, asked for once and then again after half a day: Scryfall's prices change daily. */
const printingCache = new Map<string, { at: number; list: Promise<Printing[]> }>();
const PRINTINGS_FOR = 12 * 3600_000;

/** The owner's priority order first; projects never ordered follow, most recently used first. */
function byPriority(a: ProjectRec, b: ProjectRec) {
  const pa = a.priority ?? Infinity;
  const pb = b.priority ?? Infinity;
  if (pa !== pb) return pa - pb;
  return (b.lastActivityAt ?? b.createdAt).localeCompare(a.lastActivityAt ?? a.createdAt);
}

export const api = {
  /** Result count for a query, before a project is created. */
  async preview(q: string) {
    if (!q.trim()) fail('The search is empty');
    const page = await searchFirstPage(q);
    return { total: page.total, warnings: page.warnings };
  },

  /** Commander picker: cards that can be a commander, matched by name. */
  async commanders(q: string): Promise<Card[]> {
    const words = q.trim().split(/\s+/).map((w) => `name:"${w.replace(/["“”]/g, '')}"`).join(' ');
    const page = await searchFirstPage(`is:commander ${words}`, 'edhrec');
    const cards = page.cards.slice(0, 12).map(toCard);
    const db = await getDb();
    const tx = db.transaction('cards', 'readwrite');
    for (const c of cards) void tx.store.put(c);
    await tx.done;
    return cards;
  },

  async projects(): Promise<Project[]> {
    const recs = (await (await getDb()).getAll('projects')) as ProjectRec[];
    recs.sort(byPriority);
    // Report each project's place in the list as its priority (1 = first).
    const top = recs[0]?.id ?? null;
    // A project saved without its numbers (an old record) gets them worked out here.
    return Promise.all(recs.map(async (p, i) => toProject({ ...p, priority: i + 1 }, p.status === 'ready' ? p.state ?? await freshState(p) : null, top)));
  },

  /** The days the daily goal was met, on whichever project was the first then, and how many in a row. */
  async streak(): Promise<Streak> {
    const recs = (await (await getDb()).getAll('projects')) as ProjectRec[];
    return streakOf(recs.flatMap((p) => p.goalDays ?? []).filter((d) => d >= GOAL_FROM));
  },

  project: projectNow,

  async createProject(n: NewProject): Promise<Project> {
    if (!n.name.trim()) fail('Give the project a name');
    if (!n.query.trim()) fail('The search is empty');
    // A new project goes to the end of the priority order.
    const last = ((await (await getDb()).getAll('projects')) as ProjectRec[]).reduce((m, p) => Math.max(m, p.priority ?? 0), 0);
    const rec: Omit<ProjectRec, 'id'> = {
      priority: last + 1,
      name: n.name.trim(), query: n.query.trim(), builder: n.builder, format: n.format,
      deckSize: DECK_SIZE, commanderId: n.commanderId, sort: n.sort,
      ignoreBad: false, basics: {}, currentRound: 1, status: 'loading',
      load: { fetched: 0, total: 0, error: null }, createdAt: now(), lastActivityAt: null,
      rounds: [], state: null,
    };
    const id = Number(await (await getDb()).add('projects', rec));
    void downloadProject(id);
    return toProject({ ...rec, id }, null);
  },

  async rename(id: number | string, name: string): Promise<Project> {
    const p = await getRec(id);
    if (name.trim()) p.name = name.trim();
    p.state = await freshState(p);
    await (await getDb()).put('projects', p);
    return toProject(p, p.state);
  },

  async deleteProject(id: number | string) {
    const pid = Number(id);
    expectLess();
    const tx = (await getDb()).transaction(['projects', 'rc', 'log'], 'readwrite');
    // The goal days it had are yours, not its own: the first of the others keeps them, or the streak would break.
    const all = (await tx.objectStore('projects').getAll()) as ProjectRec[], days = all.find((p) => p.id === pid)?.goalDays;
    const heir = days?.length ? all.filter((p) => p.id !== pid).sort(byPriority)[0] : undefined;
    if (heir) void tx.objectStore('projects').put({ ...heir, goalDays: [...new Set([...(heir.goalDays ?? []), ...days!])].sort() });
    void tx.objectStore('projects').delete(pid);
    void tx.objectStore('rc').delete(IDBKeyRange.bound([pid], [pid, []]));
    let cur = await tx.objectStore('log').index('pr').openCursor(IDBKeyRange.bound([pid, 0], [pid, Infinity]));
    while (cur) { void cur.delete(); cur = await cur.continue(); }
    await tx.done;
    dropCache(pid);
    return { ok: true as const };
  },

  async retry(id: number | string): Promise<Project> {
    const p = await getRec(id);
    if (p.status !== 'error') fail('Nothing to retry');
    const next: ProjectRec = { ...p, status: 'loading', load: { fetched: 0, total: 0, error: null } };
    await (await getDb()).put('projects', next);
    void downloadProject(p.id);
    return toProject(next, null);
  },

  /** Next cards to swipe. mode "maybe" returns this round's Maybe cards instead, "session" those of the shuffle batch. */
  async queue(id: number | string, mode: 'swipe' | 'maybe' | 'session', limit = 8, cat: string | null = null) {
    const p = await getReady(id);
    const { items, byId } = await loadRound(p.id, p.currentRound);
    const ids: string[] = [];
    if (mode === 'session') {
      // The batch's cards in the order they were dealt; decided ones are skipped.
      const s = p.session && p.session.round === p.currentRound ? p.session.ids : [];
      for (const cid of s) {
        const i = byId.get(cid);
        if (i && !i.d && ids.push(cid) >= limit) break;
      }
    }
    for (const i of mode === 'session' ? [] : items) {
      if (cat && mode === 'swipe' && i.cat !== cat) continue;
      if ((mode === 'maybe' ? i.d === 'maybe' : !i.d) && ids.push(i.cardId) >= limit) break;
    }
    const unb = await unbannedNames();
    const cards = (await getCards(ids)).map((c) => ({
      ...c, ...(p.notes?.[c.id] ? { note: p.notes[c.id] } : {}),
      ...(byId.get(c.id)?.newAt ? { isNew: true, unbanned: unb.has(c.name) || undefined } : {}),
    }));
    return { cards, state: computeState(p, items) };
  },

  /**
   * Deals a new daily-shuffle batch: `size` random cards not decided yet in the
   * current round. Decisions are stored per card, so the ordered mode and the
   * shuffle share progress and no card is ever shown twice.
   */
  async startShuffle(id: number | string, size = 100): Promise<Project> {
    const p = await getReady(id);
    const { items } = await loadRound(p.id, p.currentRound);
    const open = items.filter((i) => !i.d).map((i) => i.cardId);
    shuffle(open);
    p.session = { round: p.currentRound, ids: open.slice(0, size), startedAt: now() };
    p.state = computeState(p, items);
    await (await getDb()).put('projects', p);
    return toProject(p, p.state);
  },

  /** Set a card's decision in the current round (swipe, resolve a maybe, or rescue a cut). */
  async swipe(id: number | string, cardId: string, decision: Decision) {
    const p = await getReady(id);
    const mem = await loadRound(p.id, p.currentRound);
    const rc = mem.byId.get(cardId) ?? fail('That card isn’t in this round any more');
    if (rc.d === decision) return { state: computeState(p, mem.items) };

    const prev = rc.d;
    rc.d = decision;
    if (prev === null) countToday(p, 1); // a card decided for the first time
    p.lastActivityAt = now();
    p.state = computeState(p, mem.items);
    const tx = (await getDb()).transaction(['projects', 'rc', 'log'], 'readwrite');
    void tx.objectStore('rc').put(rc);
    void tx.objectStore('log').add({ pid: p.id, round: p.currentRound, cardId, prev, d: decision } satisfies LogRec);
    void tx.objectStore('projects').put(p);
    await tx.done;
    return { state: p.state };
  },

  /** Undo the latest decision change in the current round. Unlimited. */
  async undo(id: number | string) {
    const p = await getReady(id);
    const mem = await loadRound(p.id, p.currentRound);
    const tx = (await getDb()).transaction(['projects', 'rc', 'log'], 'readwrite');
    const cur = await tx.objectStore('log').index('pr').openCursor(IDBKeyRange.only([p.id, p.currentRound]), 'prev');
    if (!cur) {
      await tx.done;
      return { undone: null, state: computeState(p, mem.items) };
    }
    const last = cur.value as LogRec;
    // A bulk action is undone as one step: every entry that shares its batch id.
    let count = 0;
    let c: typeof cur | null = cur;
    while (c) {
      const rec = c.value as LogRec;
      if (count > 0 && (!last.batch || rec.batch !== last.batch)) break;
      void c.delete();
      const rc = mem.byId.get(rec.cardId);
      if (rc) {
        rc.d = rec.prev;
        void tx.objectStore('rc').put(rc);
      }
      if (rec.prev === null) countToday(p, -1);
      count++;
      if (!last.batch) break;
      c = await c.continue();
    }
    p.state = computeState(p, mem.items);
    void tx.objectStore('projects').put(p);
    await tx.done;
    const [card] = count === 1 ? await getCards([last.cardId]) : [];
    return { undone: { card: card ?? null, from: last.d, to: last.prev, count }, state: p.state };
  },

  /** Puts one card back to what it was before its latest change, whatever was decided since (the Undo on a message). */
  async takeBack(id: number | string, cardId: string) {
    const p = await getReady(id);
    const mem = await loadRound(p.id, p.currentRound);
    const tx = (await getDb()).transaction(['projects', 'rc', 'log'], 'readwrite');
    let cur = await tx.objectStore('log').index('pr').openCursor(IDBKeyRange.only([p.id, p.currentRound]), 'prev');
    while (cur && (cur.value as LogRec).cardId !== cardId) cur = await cur.continue();
    const rc = mem.byId.get(cardId);
    if (cur && rc) {
      const { prev } = cur.value as LogRec;
      void cur.delete();
      rc.d = prev;
      void tx.objectStore('rc').put(rc);
      if (prev === null) countToday(p, -1);
      p.state = computeState(p, mem.items);
      void tx.objectStore('projects').put(p);
    }
    await tx.done;
    return { state: computeState(p, mem.items) };
  },

  /** Re-sorts the cards still to review in the current round. Decided cards are untouched. */
  async reorder(id: number | string, sort: SortKey): Promise<Project> {
    const p = await getReady(id);
    const mem = await loadRound(p.id, p.currentRound);
    const todo = mem.items.filter((i) => !i.d);
    const cards = new Map((await getCards(todo.map((i) => i.cardId))).map((c) => [c.id, c]));
    const slots = todo.map((i) => i.pos).sort((a, b) => a - b);
    const byName = (a: Rc, b: Rc) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    const colorRank = (c?: Card) => {
      const cols = c?.colors ?? [];
      return cols.length === 0 ? 7 : cols.length > 1 ? 6 : 'WUBRG'.indexOf(cols[0]);
    };
    const val: Record<SortKey, (a: Rc, b: Rc) => number> = {
      name: byName,
      type: (a, b) => categoryRank(a.cat) - categoryRank(b.cat),
      cmc: (a, b) => (cards.get(a.cardId)?.cmc ?? 0) - (cards.get(b.cardId)?.cmc ?? 0),
      color: (a, b) => colorRank(cards.get(a.cardId)) - colorRank(cards.get(b.cardId)),
      random: () => 0,
    };
    if (sort === 'random') shuffle(todo);
    else todo.sort((a, b) => val[sort](a, b) || byName(a, b));
    todo.forEach((rc, i) => { rc.pos = slots[i]; });
    mem.items.sort((a, b) => a.pos - b.pos);
    p.sort = sort;
    const tx = (await getDb()).transaction(['projects', 'rc'], 'readwrite');
    for (const rc of todo) void tx.objectStore('rc').put(rc);
    void tx.objectStore('projects').put(p);
    await tx.done;
    return toProject(p, p.state);
  },

  /**
   * Asks Scryfall for cards that match the project's search but are not in its
   * pool yet (newly previewed or newly released cards) and adds them to the
   * current round as undecided, in their place in the project's order.
   */
  async scanNewCards(id: number | string): Promise<{ added: number; names: string[] }> {
    const start = await getReady(id);
    const today = localDay();
    // Scryfall marks preview cards "not legal" until release day, so unreleased paper cards are accepted too.
    const query = start.query.replace(/(?<![-\w])legal:(\w+)/g, `(legal:$1 or (date>${today} game:paper -layout:token -layout:double_faced_token -layout:emblem -layout:art_series -st:token -st:memorabilia))`);
    // Usually only printings from shortly before the project was created onwards can be new to it.
    // But when the Commander ban list has changed since the last full check (or there never was one),
    // the whole search runs once: an old card that was just unbanned (Sylvan Primordial, printed in
    // 2012) is new to the pool too. Cards are matched by oracle id, so nothing already there comes twice.
    const since = localDay(new Date(new Date(start.createdAt).getTime() - 45 * 86400_000));
    const bans = await banList().catch(() => null);
    const bansKey = bans ? banKey(bans.names) : null;
    const full = bansKey != null && start.bansKey !== bansKey;
    const raw = await searchAll(full ? query : `${query} date>=${since}`, 'name', () => {});
    const seen = new Set<string>();
    const found = raw.filter(isRealCard).map(toCard).filter((c) => c.id && c.name && !seen.has(c.id) && seen.add(c.id));

    const { p, fresh, names } = await inLine(() => addFound(id, found, full ? bansKey : null));
    // Put them where they belong in the project's order, e.g. with the other planeswalkers.
    if (fresh && p.sort !== 'random') await api.reorder(p.id, p.sort);
    notifyChange();
    window.dispatchEvent(new Event('stm:projects'));
    return { added: fresh, names };
  },

  async rounds(id: number | string): Promise<RoundInfo[]> {
    const p = await getReady(id);
    return Promise.all(
      p.rounds.map(async (r) => ({ ...r, ...counts((await loadRound(p.id, r.number)).items) })),
    );
  },

  /** One round of a project, or null when it never had it. */
  async round(id: number | string, number: number): Promise<RoundInfo | null> {
    const p = await getReady(id);
    const r = p.rounds.find((x) => x.number === number);
    return r ? { ...r, ...counts((await loadRound(p.id, number)).items) } : null;
  },

  /**
   * The cards of one list of a round (keep, maybe, cut or undecided) by card type, A to Z in each:
   * `count` of them from `from` on, only one type with `cat`; `types` counts the whole list by type.
   */
  async roundCards(id: number | string, round: number, list: Decision | 'undecided', cat: string | null = null, from = 0, count = 120) {
    const p = await getReady(id);
    const { items } = await loadRound(p.id, round);
    const all = items.filter((i) => (list === 'undecided' ? !i.d : i.d === list));
    const n = new Map<string, number>();
    for (const i of all) n.set(i.cat ?? 'Other', (n.get(i.cat ?? 'Other') ?? 0) + 1);
    const wanted = all
      .filter((i) => !cat || (i.cat ?? 'Other') === cat)
      .sort(byType);
    return {
      total: wanted.length,
      types: CATEGORIES.filter((c) => n.has(c)).map((c): [string, number] => [c, n.get(c)!]),
      cards: await getCards(wanted.slice(from, from + count).map((i) => i.cardId)),
    };
  },

  /** `count` cards of each list of a round from `from` on, the last decision in front, and how many each holds. */
  async piles(id: number | string, round: number, from = 0, count = 24, only?: Decision | 'undecided') {
    const all = await pilesOf(await getReady(id), round);
    const names = only ? [only] : (['keep', 'maybe', 'cut', 'undecided'] as const);
    const cards = new Map((await getCards(names.flatMap((l) => all[l].slice(from, from + count).map((i) => i.cardId)))).map((c) => [c.id, c]));
    return Object.fromEntries(names.map((l) => [l, { total: all[l].length, cards: all[l].slice(from, from + count).flatMap((i) => cards.get(i.cardId) ?? []) }])) as Record<Decision | 'undecided', { total: number; cards: Card[] }>;
  },

  /** Your notes on this project's cards, by card. */
  async notes(id: number | string): Promise<Record<string, string>> {
    return (await getRec(id)).notes ?? {};
  },
  /** Changes a note on a card; empty takes it away. */
  async setNote(id: number | string, cardId: string, text: string) {
    const p = await getRec(id);
    const next = { ...(p.notes ?? {}) };
    if (text.trim()) next[cardId] = text.trim().slice(0, 300);
    else delete next[cardId];
    p.notes = next;
    await (await getDb()).put('projects', p);
    return next;
  },

  /**
   * Find a card anywhere in the project by part of its name (accents don't matter): where it stands
   * in this round, or the round it was left behind in.
   */
  async findCards(id: number | string, q: string): Promise<{ total: number; found: { card: Card; d: Decision | null; round: number; here: boolean }[] }> {
    const p = await getReady(id);
    const needle = bare(q.trim());
    if (needle.length < 2) return { total: 0, found: [] };
    const named = matcher(q);
    const hits = new Map<string, Rc>();
    for (let r = p.currentRound; r >= 1; r--) {
      for (const i of (await loadRound(p.id, r)).items) if (!hits.has(i.cardId) && named(i.name)) hits.set(i.cardId, i);
    }
    const list = [...hits.values()].sort((a, b) => Number(bare(b.name).startsWith(needle)) - Number(bare(a.name).startsWith(needle)) || a.name.localeCompare(b.name));
    const shown = list.slice(0, 30);
    const cards = new Map((await getCards(shown.map((i) => i.cardId))).map((c) => [c.id, c]));
    return { total: list.length, found: shown.flatMap((i) => (cards.has(i.cardId) ? [{ card: cards.get(i.cardId)!, d: i.d, round: i.round, here: i.round === p.currentRound }] : [])) };
  },

  /** Cards you keep (or might) in your Commander projects whose names are on a list: the ban list. */
  async keptAmong(names: string[]): Promise<Held[]> {
    const on = new Set(names);
    const out: Held[] = [];
    for (const p of await (await getDb()).getAll('projects')) {
      if (p.status !== 'ready' || p.format !== 'commander') continue;
      for (const i of (await loadRound(p.id, p.currentRound)).items) {
        if ((i.d === 'keep' || i.d === 'maybe') && on.has(i.name)) out.push({ project: p.id, projectName: p.name, cardId: i.cardId, name: i.name });
      }
    }
    return out;
  },

  /** Close the current round; its kept cards become the next round's pool. */
  async nextRound(id: number | string): Promise<Project> {
    const p = await getReady(id);
    const mem = await loadRound(p.id, p.currentRound);
    const s = computeState(p, mem.items);
    if (s.remaining > 0) fail('There are still cards to review this round');
    if (s.maybe > 0) fail('Resolve every Maybe as Keep or Cut first');
    if (s.keep === 0) fail('No cards were kept');
    const t = now();
    const next = p.currentRound + 1;
    const pool: Rc[] = mem.items.filter((i) => i.d === 'keep').map((i) => ({ ...i, round: next, d: null }));
    p.rounds = [
      ...p.rounds.map((r) => (r.number === p.currentRound ? { ...r, status: 'closed' as const, closedAt: t } : r)),
      { number: next, status: 'active', startedAt: t, closedAt: null },
    ];
    p.currentRound = next;
    p.basics = {}; // another round, another number of places for lands
    p.lastActivityAt = t;
    p.state = computeState(p, pool);
    const tx = (await getDb()).transaction(['projects', 'rc'], 'readwrite');
    for (const r of pool) void tx.objectStore('rc').put(r);
    void tx.objectStore('projects').put(p);
    await tx.done;
    return toProject(p, p.state);
  },

  /**
   * ManaBox-style decklist: "1 Card Name" per line under "// SECTION" headers
   * (commander first, then each card type). A finished deck has its basic lands with its lands.
   * Cards with a chosen printing name it as "(SET) number", which ManaBox imports.
   */
  async exportDeck(id: number | string) {
    const p = await getReady(id);
    const { s, kept } = await deckOf(p);
    const basics = Object.entries((await landsOf(p, s, kept)).lands).filter(([, n]) => n > 0);
    const sections: string[] = [];
    // Card names are used exactly as stored; a picked printing only adds its set and number.
    const line = (cardId: string, name: string) => {
      const pick = p.printings?.[cardId];
      return pick ? `1 ${name} (${pick.set.toUpperCase()}) ${pick.number}` : `1 ${name}`;
    };
    if (p.commanderId) {
      const [cmd] = await getCards([p.commanderId]);
      if (cmd) sections.push(['// COMMANDER', line(cmd.id, cmd.name)].join('\n'));
    }
    for (const cat of CATEGORIES) {
      const lines = kept
        .filter((i) => (i.cat ?? 'Other') === cat)
        .sort((x, y) => x.name.localeCompare(y.name, undefined, { sensitivity: 'base' }))
        .map((i) => line(i.cardId, i.name));
      if (cat === 'Lands') lines.push(...basics.map(([name, n]) => `${n} ${name}`));
      if (lines.length) sections.push([`// ${cat.toUpperCase()}`, ...lines].join('\n'));
    }
    return {
      text: sections.join('\n\n'),
      count: kept.length + (p.commanderId ? 1 : 0) + basics.reduce((n, [, x]) => n + x, 0),
      fileName: `${p.name.replace(/[\\/:*?"<>|\s]+/g, ' ').trim() || 'deck'}.txt`,
    };
  },

  // ---------- final round: printings ----------

  /** The last cards decided in the current round, newest first, each once, with where it stands now. */
  async recentDecisions(id: number | string, limit = 30): Promise<{ card: Card; d: Decision }[]> {
    const p = await getReady(id);
    const mem = await loadRound(p.id, p.currentRound);
    const ids: string[] = [];
    const seen = new Set<string>();
    let cur = await (await getDb()).transaction('log').store.index('pr').openCursor(IDBKeyRange.only([p.id, p.currentRound]), 'prev');
    while (cur && ids.length < limit) {
      const { cardId } = cur.value as LogRec;
      if (!seen.has(cardId) && mem.byId.get(cardId)?.d) ids.push(cardId);
      seen.add(cardId);
      cur = await cur.continue();
    }
    const cards = new Map((await getCards(ids)).map((c) => [c.id, c]));
    return ids.flatMap((x) => (cards.has(x) ? [{ card: cards.get(x)!, d: mem.byId.get(x)!.d! }] : []));
  },

  /** The deck as it stands: what is kept by type, its basic lands (`own` when you set them), how many cards that makes, and how many printings are chosen. */
  async deck(id: number | string) {
    const p = await getReady(id);
    const { s, kept, ids } = await deckOf(p);
    const n = new Map<string, number>();
    for (const i of kept) n.set(i.cat ?? 'Other', (n.get(i.cat ?? 'Other') ?? 0) + 1);
    const { colors, lands, own, places } = await landsOf(p, s, kept);
    return {
      complete: s.complete, commander: p.commanderId ? 1 : 0, kept: kept.length, colors, lands, own, places, size: DECK_SIZE,
      total: ids.length + Object.values(lands).reduce((a, b) => a + b, 0),
      types: CATEGORIES.filter((c) => n.has(c)).map((c): [string, number] => [c, n.get(c)!]),
      picked: ids.filter((x) => p.printings?.[x]).length, of: ids.length,
    };
  },

  /** Sets the number of each basic land by its name; null leaves it to the app again. */
  async setBasics(id: number | string, lands: Record<string, number> | null) {
    const p = await getRec(id);
    p.basics = Object.fromEntries(Object.entries(lands ?? {}).filter(([k]) => LAND_NAMES.has(k)).map(([k, n]) => [k, Math.max(0, Math.min(DECK_SIZE, Math.floor(n) || 0))]));
    // A land taken out of the finished deck makes room for a card: the number planned goes down with it.
    if (lands && p.lands) p.lands = Math.min(p.lands, Object.values(p.basics).reduce((a, b) => a + b, 0));
    await (await getDb()).put('projects', p);
  },

  /** How many basic lands the deck is to have, said at any time while sorting. They take their places from the cards to keep. */
  async setLands(id: number | string, n: number): Promise<Project> {
    const p = await getReady(id);
    p.lands = Math.max(0, Math.min(roomOf(p), Math.floor(n) || 0));
    p.basics = {};
    p.state = computeState(p, (await loadRound(p.id, p.currentRound)).items);
    await (await getDb()).put('projects', p);
    return toProject(p, p.state);
  },

  /** The finished deck's cards (commander first) and the printings picked so far. */
  async deckCards(id: number | string) {
    const p = await getReady(id);
    const { s, ids } = await deckOf(p);
    const cards = await getCards(ids);
    const order = new Map(ids.map((cid, i) => [cid, i]));
    cards.sort((a, b) => order.get(a.id)! - order.get(b.id)!);
    return { cards, commanderId: p.commanderId, picks: p.printings ?? {}, complete: s.complete };
  },

  /** Cards this phone holds, by id. */
  cardsById: getCards,

  /** Every paper printing of a card with its market prices, the newest first. */
  printingsOf(oracleId: string): Promise<Printing[]> {
    const had = printingCache.get(oracleId);
    if (had && Date.now() - had.at < PRINTINGS_FOR) return had.list;
    const list = fetchPrintings(oracleId);
    printingCache.set(oracleId, { at: Date.now(), list });
    list.catch(() => printingCache.delete(oracleId));
    return list;
  },

  /** Saves the priority order: the projects' ids, first to last. */
  async setPriorities(ids: number[]) {
    const db = await getDb();
    const tx = db.transaction('projects', 'readwrite');
    const recs = (await tx.store.getAll()) as ProjectRec[];
    const rank = new Map(ids.map((id, i) => [id, i + 1]));
    // Projects missing from the list keep their relative order after the listed ones.
    let next = ids.length + 1;
    for (const p of recs.sort(byPriority)) {
      void tx.store.put({ ...p, priority: rank.get(p.id) ?? next++ });
    }
    await tx.done;
    return { ok: true as const };
  },

  /** Sets the art shown for a project, or null for the commander's default art. */
  async setArt(id: number | string, art: { image: string; card?: string; label: string } | null): Promise<Project> {
    const p = await getRec(id);
    p.art = art;
    await (await getDb()).put('projects', p);
    return toProject(p, p.status === 'ready' ? await freshState(p) : null);
  },

  /** Records (or clears, with null) the printing chosen for a card. */
  async setPrinting(id: number | string, oracleId: string, pick: PrintingPick | null) {
    const p = await getRec(id);
    const next = { ...(p.printings ?? {}) };
    if (pick) next[oracleId] = pick;
    else delete next[oracleId];
    p.printings = next;
    await (await getDb()).put('projects', p);
    return next;
  },

  /** Current price of each picked printing in the deck (USD, from Scryfall) and the total. Cards marked foil use the foil (or etched) price. */
  async deckPrices(id: number | string) {
    const p = await getReady(id);
    const { ids } = await deckOf(p);
    const picks = p.printings ?? {};
    const picked = ids.filter((cid) => picks[cid]);
    const prices = await fetchPricesById([...new Set(picked.map((cid) => picks[cid].scryfallId))]);
    const lines: Record<string, number | null> = {};
    let total = 0;
    let unpriced = 0;
    for (const cid of picked) {
      const pick = picks[cid];
      const pr = prices.get(pick.scryfallId);
      const v = !pr ? null : pick.foil ? (pr.usdFoil ?? pr.usdEtched) : (pr.usd ?? pr.usdFoil ?? pr.usdEtched);
      lines[cid] = v;
      if (v == null) unpriced++;
      else total += v;
    }
    return { lines, total, unpriced };
  },
};

// Every method that changes saved data takes its turn and reports it, so the automatic backup can
// follow; every other one reads what is there once those before it are saved. The rounds held in memory are read again after one that could not be saved, and after a
// phone let go of the database while the app slept.
const CHANGES = new Set(['rename', 'deleteProject', 'swipe', 'undo', 'startShuffle', 'setPrinting', 'setNote', 'takeBack', 'setPriorities', 'setArt', 'reorder', 'nextRound', 'setBasics', 'setLands']);
const forget = () => roundCache.clear();
for (const [k, fn] of Object.entries(api) as [string, (...a: any[]) => Promise<unknown>][]) {
  (api as any)[k] = !CHANGES.has(k) ? async (...a: any[]) => { if (under) await caughtUp(); return steady(() => fn(...a), forget); } : async (...a: any[]) => {
    const r = await inLine(() => steady(() => fn(...a), forget).catch((e) => { forget(); throw e; }));
    notifyChange();
    return r;
  };
}

/** A card this phone does not have yet: a backup holds names and decisions, not texts and pictures. */
const nameOnly = (id: string, name: string, waiting?: true): Card => ({
  id, name: name || 'Unknown card', manaCost: null, cmc: 0, colors: [], colorIdentity: [],
  typeLine: '', oracleText: '', power: null, toughness: null, loyalty: null, rarity: null, setName: null,
  prices: { usd: null, eur: null }, edhrecRank: null, images: { normal: null, large: null, artCrop: null },
  backImages: null, faces: null, scryfallUri: null, ...(waiting && { waiting }),
});

const DUE = 'stm.cardsDue'; // set while names stand in for cards that are still to come
const due = () => { try { return localStorage.getItem(DUE) === '1'; } catch { return false; } };
let filling: Promise<number> | null = null;
/**
 * Fetches the cards this phone lacks: after a restore and, when that was cut short, whenever the app
 * opens or comes back online. Until then each stands there by its name, so nothing is missing from a
 * list. Every batch is kept as it comes. Gives how many are still to come.
 */
export function fillCards(onProgress: (done: number, total: number) => void = () => {}): Promise<number> {
  filling ??= (async () => {
    const db = await getDb();
    const keys = (await db.getAllKeys('rc')) as [number, number, string][];
    const leaders = ((await db.getAll('projects')) as ProjectRec[]).flatMap((p) => p.commanderId ?? []);
    const inDecks: { id: string; name: string }[] = [...(await list<OwnDeck>(DECKS)).flatMap((d) => d.cards), ...(await list<Owned>(OWNED)).map((o) => ({ id: o.card, name: o.name }))];
    const have = new Set((await db.getAllKeys('cards')) as string[]);
    const missing = [...new Set([...leaders, ...keys.map((k) => k[2]), ...inDecks.map((c) => c.id)])].filter((id) => !have.has(id));
    const names = new Map<string, string>();
    if (missing.length) {
      for (const c of inDecks) names.set(c.id, c.name);
      for (const r of (await db.getAll('rc')) as Rc[]) names.set(r.cardId, r.name);
      try { localStorage.setItem(DUE, '1'); } catch { /* ignore */ }
      await keep(missing.map((id) => nameOnly(id, names.get(id) ?? '', true)));
    } else if (!due()) return 0;
    const lacking = ((await db.getAll('cards')) as Card[]).filter((c) => c.waiting);
    for (const c of lacking) names.set(c.id, c.name);
    let left = lacking.length;
    try {
      await fetchByOracleIds(lacking.map((c) => c.id), async (cards, asked) => {
        const got = new Set(cards.map((c) => c.id));
        // One Scryfall no longer knows keeps its name for good, so no decision is lost.
        await keep([...cards, ...asked.filter((id) => !got.has(id)).map((id) => nameOnly(id, names.get(id)!))]);
        left -= asked.length;
        onProgress(lacking.length - left, lacking.length);
      });
      localStorage.removeItem(DUE);
    } catch { /* no connection: what came is kept, the rest follows */ }
    window.dispatchEvent(new Event('stm:projects'));
    return left;
  })().finally(() => { filling = null; });
  return filling;
}
async function keep(cards: Card[]) {
  const tx = (await getDb()).transaction('cards', 'readwrite');
  for (const c of cards) void tx.store.put(c);
  await tx.done;
}

onRestore(async (onProgress) => {
  forget();
  const left = await fillCards(onProgress);
  return left ? `${left.toLocaleString()} card${left === 1 ? '' : 's'} still to come from Scryfall: that goes on by itself when you are online.` : null;
});
