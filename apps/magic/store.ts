/**
 * All app data, stored on this device in IndexedDB. Nothing leaves the phone
 * except the search requests sent to Scryfall.
 *
 * Stores:
 *   projects  one record per project (settings, rounds, cached progress)
 *   cards     every card a search has returned, by Scryfall oracle id
 *   rc        "round cards": one record per card per round, with its decision
 *   log       every decision change, so undo is unlimited and exact
 *   bad       the global bad-cards list
 */
import type {
  PrintingPick,
  Card, Decision, NewProject, Project, ProjectState, RoundInfo, SortKey,
} from './api';
import { CATEGORIES, categoryOf, categoryRank } from './cards';
import { banKey, banList, unbannedNames } from './news';
import {
  fetchByOracleIds, fetchPricesById, fetchPrintings, isRealCard, isRealStoredCard, searchAll, searchFirstPage, toCard,
  type Printing,
} from './scryfall';

const ALL_BASICS = [
  'Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Wastes',
  'Snow-Covered Plains', 'Snow-Covered Island', 'Snow-Covered Swamp',
  'Snow-Covered Mountain', 'Snow-Covered Forest', 'Snow-Covered Wastes',
];
const DECISIONS: Decision[] = ['keep', 'cut', 'maybe', 'bad'];
/** Every deck is exactly 100 cards. Basic lands are added outside the app, in whatever slots are left. */
const DECK_SIZE = 100;
/** The daily goal: this many new decisions in a day (one shuffle batch). */
export const DAILY_GOAL = 100;
/**
 * Fresh start (owner request, December 2026, a New Year motivator): goal days count from
 * Monday, January 4, 2027, the first full week of 2027. Today's count still runs before then.
 */
export const GOAL_FROM = '2027-01-04';
const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

import {
  fail, getDb, notifyChange, now, onRestored, setCardFetcher,
  exportBackup, importBackup, storageInfo,
  type LogRec, type ProjectRec, type Rc,
} from '../../shared/store';
export { download, notifyChange } from '../../shared/store';

// ---------- in-memory view of rounds (kept in step with the database) ----------

interface RoundMem { items: Rc[]; byId: Map<string, Rc> }
const roundCache = new Map<string, RoundMem>();
let badSet: Set<string> | null = null;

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

async function getBad(): Promise<Set<string>> {
  if (!badSet) badSet = new Set((await (await getDb()).getAllKeys('bad')) as string[]);
  return badSet;
}

async function getRec(id: number | string): Promise<ProjectRec> {
  const p = (await (await getDb()).get('projects', Number(id))) as ProjectRec | undefined;
  return p ?? fail('Project not found');
}
async function getReady(id: number | string) {
  const p = await getRec(id);
  if (p.status !== 'ready') fail('Project cards are not loaded yet');
  return p;
}

function counts(p: ProjectRec, items: Rc[], bad: Set<string>) {
  const c = { pool: items.length, keep: 0, cut: 0, maybe: 0, bad: 0, hidden: 0, undecided: 0 };
  for (const i of items) {
    if (i.d) c[i.d]++;
    else if (!p.ignoreBad && bad.has(i.cardId)) c.hidden++; // hidden by the global bad list
    else c.undecided++;
  }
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
  if (n >= DAILY_GOAL && day >= GOAL_FROM && !(p.goalDays ?? []).includes(day)) p.goalDays = [...(p.goalDays ?? []), day].slice(-120);
}

/** Everything the UI shows about where a project stands. */
function computeState(p: ProjectRec, items: Rc[], bad: Set<string>): ProjectState {
  const c = counts(p, items, bad);
  const byType: ProjectState['byType'] = {};
  let newCount = 0;
  for (const i of items) {
    if (!i.d && !p.ignoreBad && bad.has(i.cardId)) continue; // hidden
    if (!i.d && i.newAt) newCount++;
    const t = (byType[i.cat ?? 'Other'] ??= { total: 0, reviewed: 0 });
    t.total++;
    if (i.d) t.reviewed++;
  }
  // Progress of the daily-shuffle batch. A card counts as done once it is decided in
  // either mode, hidden by the bad list, or gone from the pool.
  let session: ProjectState['session'] = null;
  if (p.session && p.session.round === p.currentRound && p.session.ids.length) {
    const ids = new Set(p.session.ids);
    let open = 0;
    for (const i of items) {
      if (ids.has(i.cardId) && !i.d && (p.ignoreBad || !bad.has(i.cardId))) open++;
    }
    session = { done: ids.size - open, size: ids.size };
  }
  const commanderCount = p.commanderId ? 1 : 0;
  const target = DECK_SIZE - commanderCount; // the most non-basic cards a deck can hold
  const total = c.pool - c.hidden;
  const reviewed = c.keep + c.cut + c.maybe + c.bad;
  const resolved = c.undecided === 0 && c.maybe === 0;
  // Ready: the round is fully decided and the kept cards fit in the deck. Slots left
  // open are for basic lands. (A fresh round whose whole pool already fits also counts.)
  const freshFit = reviewed === 0 && p.currentRound > 1 && total <= target;
  return {
    round: p.currentRound, total, reviewed, remaining: c.undecided,
    keep: c.keep, cut: c.cut, maybe: c.maybe, bad: c.bad, hidden: c.hidden,
    deckSize: DECK_SIZE, commanderCount, target,
    toCut: (freshFit ? total : c.keep) - target, // >0: still to cut, <0: slots open for basics
    resolved,
    complete: total > 0 && ((resolved && c.keep > 0 && c.keep <= target) || freshFit),
    deckFromPool: freshFit,
    newCount,
    session,
    ...dailyState(p),
    byType,
  };
}

async function freshState(p: ProjectRec): Promise<ProjectState | null> {
  if (p.status !== 'ready') return null;
  return computeState(p, (await loadRound(p.id, p.currentRound)).items, await getBad());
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
    deckSize: p.deckSize,
    commander: p.commanderId ? ((await db.get('cards', p.commanderId)) as Card) ?? null : null,
    sort: p.sort, ignoreBad: p.ignoreBad, basics: p.basics, status: p.status, load: p.load,
    createdAt: p.createdAt, lastActivityAt: p.lastActivityAt,
    scannedAt: p.scannedAt ?? null, lastAdded: p.lastAdded ?? null, bansKey: p.bansKey ?? null,
    // The daily goal is always worked out afresh: a cached state may be from an older
    // version (no daily fields) or from another day.
    priority: p.priority ?? 0, art: p.art ?? null, dailyGoal: p.id === topId, state: state && { ...state, ...dailyState(p) },
  };
}

async function getCards(ids: string[]): Promise<Card[]> {
  const db = await getDb();
  const tx = db.transaction('cards');
  const cards = await Promise.all(ids.map((id) => tx.store.get(id) as Promise<Card | undefined>));
  return cards.filter((c): c is Card => !!c);
}

function cleanBasics(raw: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const name of ALL_BASICS) {
    const n = Math.floor(Number(raw[name]));
    if (n > 0) out[name] = Math.min(n, 999);
  }
  return out;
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
    const bad = await getBad();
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
    next.state = computeState(next, rcs, bad);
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
/**
 * Removes tokens and other non-cards that a new-card check added to a project
 * (only cards carrying `newAt` are considered), together with their undo-log
 * entries and any place on the bad list. Returns how many were removed.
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

  const tx = db.transaction(['projects', 'rc', 'log', 'bad'], 'readwrite');
  for (const r of junk) void tx.objectStore('rc').delete([r.pid, r.round, r.cardId]);
  let cur = await tx.objectStore('log').index('pr').openCursor(IDBKeyRange.bound([pid, 0], [pid, Infinity]));
  while (cur) {
    if (ids.has((cur.value as LogRec).cardId)) void cur.delete();
    cur = await cur.continue();
  }
  for (const cid of ids) void tx.objectStore('bad').delete(cid);
  if (p.lastAdded) {
    const kept = p.lastAdded.names.filter((n) => !names.has(n));
    const count = p.lastAdded.count - (p.lastAdded.names.length - kept.length);
    p.lastAdded = count > 0 ? { ...p.lastAdded, names: kept, count } : null;
  }
  void tx.objectStore('projects').put(p);
  await tx.done;

  dropCache(pid);
  badSet = null;
  const cleaned = (await db.get('projects', pid)) as ProjectRec;
  cleaned.state = await freshState(cleaned);
  await db.put('projects', cleaned);
  notifyChange();
  window.dispatchEvent(new Event('stm:projects'));
  return junk.length;
}

/** Runs the clean-up for every project. */
export async function purgeNonCardsEverywhere() {
  for (const key of (await (await getDb()).getAllKeys('projects')) as number[]) await purgeNonCards(key);
}

/** The finished deck: commander first, then kept cards by card type and name. */
async function deckOf(p: ProjectRec) {
  const { items } = await loadRound(p.id, p.currentRound);
  const s = computeState(p, items, await getBad());
  const kept = items
    .filter((i) => (s.deckFromPool ? true : i.d === 'keep'))
    .sort((a, b) => categoryRank(a.cat) - categoryRank(b.cat) || a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  return { s, kept, ids: [...(p.commanderId ? [p.commanderId] : []), ...kept.map((i) => i.cardId)] };
}

const printingCache = new Map<string, Promise<Printing[]>>();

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
    const words = q.trim().split(/\s+/).map((w) => `name:"${w.replace(/"/g, '')}"`).join(' ');
    const page = await searchFirstPage(`is:commander ${words}`, 'edhrec');
    const cards = page.cards.slice(0, 12).map(toCard);
    const db = await getDb();
    const tx = db.transaction('cards', 'readwrite');
    for (const c of cards) void tx.store.put(c);
    await tx.done;
    return cards;
  },

  async projects(): Promise<Project[]> {
    await getBad();
    const recs = (await (await getDb()).getAll('projects')) as ProjectRec[];
    recs.sort(byPriority);
    // Report each project's place in the list as its priority (1 = first).
    const top = recs[0]?.id ?? null;
    // A project saved without its numbers (an old record) gets them worked out here.
    return Promise.all(recs.map(async (p, i) => toProject({ ...p, priority: i + 1 }, p.status === 'ready' ? p.state ?? await freshState(p) : null, top)));
  },

  async project(id: number | string): Promise<Project> {
    const p = await getRec(id);
    const state = await freshState(p);
    if (state && JSON.stringify(state) !== JSON.stringify(p.state)) {
      await (await getDb()).put('projects', { ...p, state });
    }
    return toProject(p, state);
  },

  async createProject(n: NewProject): Promise<Project> {
    if (!n.name.trim()) fail('Give the project a name');
    if (!n.query.trim()) fail('The search is empty');
    if (!(n.deckSize > 0 && n.deckSize <= 1000)) fail('Invalid deck size');
    await getBad();
    // A new project goes to the end of the priority order.
    const last = ((await (await getDb()).getAll('projects')) as ProjectRec[]).reduce((m, p) => Math.max(m, p.priority ?? 0), 0);
    const rec: Omit<ProjectRec, 'id'> = {
      priority: last + 1,
      name: n.name.trim(), query: n.query.trim(), builder: n.builder, format: n.format,
      deckSize: Math.floor(n.deckSize), commanderId: n.commanderId, sort: n.sort,
      ignoreBad: false, basics: {}, currentRound: 1, status: 'loading',
      load: { fetched: 0, total: 0, error: null }, createdAt: now(), lastActivityAt: null,
      rounds: [], state: null,
    };
    const id = Number(await (await getDb()).add('projects', rec));
    void downloadProject(id);
    return toProject({ ...rec, id }, null);
  },

  /** Settings that can change at any time. */
  async updateProject(
    id: number | string,
    patch: Partial<{ name: string; deckSize: number; basics: Record<string, number>; ignoreBad: boolean }>,
  ): Promise<Project> {
    const p = await getRec(id);
    if (patch.name?.trim()) p.name = patch.name.trim();
    if (patch.deckSize !== undefined) {
      const n = Math.floor(patch.deckSize);
      if (!(n > 0 && n <= 1000)) fail('Invalid deck size');
      p.deckSize = n;
    }
    if (patch.basics) p.basics = cleanBasics(patch.basics);
    if (patch.ignoreBad !== undefined) p.ignoreBad = patch.ignoreBad;
    p.state = await freshState(p);
    await (await getDb()).put('projects', p);
    return toProject(p, p.state);
  },

  async deleteProject(id: number | string) {
    const pid = Number(id);
    const tx = (await getDb()).transaction(['projects', 'rc', 'log'], 'readwrite');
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

  /** Next cards to swipe. mode "maybe" returns this round's Maybe cards instead. */
  async queue(id: number | string, mode: 'swipe' | 'maybe' | 'session', limit = 8, cat: string | null = null) {
    const p = await getReady(id);
    const { items, byId } = await loadRound(p.id, p.currentRound);
    const bad = await getBad();
    const ids: string[] = [];
    if (mode === 'session') {
      // The batch's cards in the order they were dealt; decided ones are skipped.
      const s = p.session && p.session.round === p.currentRound ? p.session.ids : [];
      for (const cid of s) {
        const i = byId.get(cid);
        if (i && !i.d && (p.ignoreBad || !bad.has(cid)) && ids.push(cid) >= limit) break;
      }
    }
    for (const i of mode === 'session' ? [] : items) {
      if (cat && mode === 'swipe' && i.cat !== cat) continue;
      const want = mode === 'maybe' ? i.d === 'maybe' : !i.d && (p.ignoreBad || !bad.has(i.cardId));
      if (want && ids.push(i.cardId) >= limit) break;
    }
    const unb = await unbannedNames();
    const cards = (await getCards(ids)).map((c) => (byId.get(c.id)?.newAt ? { ...c, isNew: true, unbanned: unb.has(c.name) || undefined } : c));
    return { cards, state: computeState(p, items, bad) };
  },

  /**
   * Deals a new daily-shuffle batch: `size` random cards not decided yet in the
   * current round. Decisions are stored per card, so the ordered mode and the
   * shuffle share progress and no card is ever shown twice.
   */
  async startShuffle(id: number | string, size = 100): Promise<Project> {
    const p = await getReady(id);
    const { items } = await loadRound(p.id, p.currentRound);
    const bad = await getBad();
    const open = items.filter((i) => !i.d && (p.ignoreBad || !bad.has(i.cardId))).map((i) => i.cardId);
    shuffle(open);
    p.session = { round: p.currentRound, ids: open.slice(0, size), startedAt: now() };
    p.state = computeState(p, items, bad);
    await (await getDb()).put('projects', p);
    return toProject(p, p.state);
  },

  /** Set a card's decision in the current round (swipe, resolve a maybe, or rescue a cut). */
  async swipe(id: number | string, cardId: string, decision: Decision) {
    const p = await getReady(id);
    const mem = await loadRound(p.id, p.currentRound);
    const bad = await getBad();
    const rc = mem.byId.get(cardId) ?? fail('Card is not in this round');
    if (rc.d === decision) return { state: computeState(p, mem.items, bad) };

    const prev = rc.d;
    const badAdded = decision === 'bad' && !bad.has(cardId);
    rc.d = decision;
    if (badAdded) bad.add(cardId);
    if (prev === null) countToday(p, 1); // a card decided for the first time
    p.lastActivityAt = now();
    p.state = computeState(p, mem.items, bad);
    try {
      const tx = (await getDb()).transaction(['projects', 'rc', 'log', 'bad'], 'readwrite');
      void tx.objectStore('rc').put(rc);
      void tx.objectStore('log').add({ pid: p.id, round: p.currentRound, cardId, prev, d: decision, badAdded } satisfies LogRec);
      if (badAdded) void tx.objectStore('bad').put({ cardId, addedAt: p.lastActivityAt });
      void tx.objectStore('projects').put(p);
      await tx.done;
    } catch (err) {
      dropCache(p.id); // memory no longer matches what was saved
      badSet = null;
      throw err;
    }
    return { state: p.state };
  },

  /** Undo the latest decision change in the current round. Unlimited. */
  async undo(id: number | string) {
    const p = await getReady(id);
    const mem = await loadRound(p.id, p.currentRound);
    const bad = await getBad();
    const tx = (await getDb()).transaction(['projects', 'rc', 'log', 'bad'], 'readwrite');
    const cur = await tx.objectStore('log').index('pr').openCursor(IDBKeyRange.only([p.id, p.currentRound]), 'prev');
    if (!cur) {
      await tx.done;
      return { undone: null, state: computeState(p, mem.items, bad) };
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
      if (rec.badAdded) {
        bad.delete(rec.cardId);
        void tx.objectStore('bad').delete(rec.cardId);
      }
      if (rec.prev === null) countToday(p, -1);
      count++;
      if (!last.batch) break;
      c = await c.continue();
    }
    p.state = computeState(p, mem.items, bad);
    void tx.objectStore('projects').put(p);
    await tx.done;
    const [card] = count === 1 ? await getCards([last.cardId]) : [];
    return { undone: { card: card ?? null, from: last.d, to: last.prev, count }, state: p.state };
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
    const today = now().slice(0, 10);
    // Scryfall marks preview cards "not legal" until release day, so unreleased paper cards are accepted too.
    const query = start.query.replace(/(?<![-\w])legal:(\w+)/g, `(legal:$1 or (date>${today} game:paper -layout:token -layout:double_faced_token -layout:emblem -layout:art_series -st:token -st:memorabilia))`);
    // Usually only printings from shortly before the project was created onwards can be new to it.
    // But when the Commander ban list has changed since the last full check (or there never was one),
    // the whole search runs once: an old card that was just unbanned (Sylvan Primordial, printed in
    // 2012) is new to the pool too. Cards are matched by oracle id, so nothing already there comes twice.
    const since = new Date(new Date(start.createdAt).getTime() - 45 * 86400000).toISOString().slice(0, 10);
    const bans = await banList().catch(() => null);
    const bansKey = bans ? banKey(bans.names) : null;
    const full = bansKey != null && start.bansKey !== bansKey;
    const raw = await searchAll(full ? query : `${query} date>=${since}`, 'name', () => {});
    const seen = new Set<string>();
    const found = raw.filter(isRealCard).map(toCard).filter((c) => c.id && c.name && !seen.has(c.id) && seen.add(c.id));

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
    // Cards already in the pool are refreshed as well: previews get their final text and better images later.
    for (const c of found) if (inPool(c.id) || fresh.includes(c)) void tx.objectStore('cards').put(c);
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
    // Read once more just before saving: a card decided meanwhile has moved today's count.
    const q = await getReady(id);
    q.scannedAt = t;
    if (full) q.bansKey = bansKey!;
    if (fresh.length) q.lastAdded = { at: t, count: fresh.length, names: shown, ...(unbanned.length ? { unbanned } : {}) };
    q.state = computeState(q, mem.items, await getBad());
    await db.put('projects', q);
    // Put them where they belong in the project's order, e.g. with the other planeswalkers.
    if (fresh.length && p.sort !== 'random') await api.reorder(p.id, p.sort);
    notifyChange();
    window.dispatchEvent(new Event('stm:projects'));
    return { added: fresh.length, names };
  },

  /** Numbers about the cards currently kept: how many, lands, and counts by type. */
  async deckStats(id: number | string) {
    const p = await getReady(id);
    const { items } = await loadRound(p.id, p.currentRound);
    const s = computeState(p, items, await getBad());
    const kept = items.filter((i) => (s.deckFromPool ? true : i.d === 'keep'));
    const byType: Record<string, number> = {};
    for (const i of kept) byType[i.cat ?? 'Other'] = (byType[i.cat ?? 'Other'] ?? 0) + 1;
    return {
      count: kept.length,
      byType: CATEGORIES.filter((c) => byType[c]).map((c) => ({ type: c as string, count: byType[c] })),
      lands: byType.Lands ?? 0,
    };
  },

  async rounds(id: number | string): Promise<RoundInfo[]> {
    const p = await getReady(id);
    const bad = await getBad();
    return Promise.all(
      p.rounds.map(async (r) => ({ ...r, ...counts(p, (await loadRound(p.id, r.number)).items, bad) })),
    );
  },

  /** Cards of one round's list (keep / cut / maybe / bad / undecided), by name. */
  async roundCards(id: number | string, round: number, list: string, offset = 0, q = '') {
    const p = await getReady(id);
    const { items } = await loadRound(p.id, round);
    const needle = q.trim().toLowerCase();
    const wanted = items
      .filter((i) => !needle || i.name.toLowerCase().includes(needle))
      .filter((i) => (list === 'undecided' ? !i.d : (DECISIONS as string[]).includes(list) ? i.d === list : true))
      .sort(
        (a, b) =>
          categoryRank(a.cat) - categoryRank(b.cat) ||
          a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
      );
    const cards = await getCards(wanted.slice(offset, offset + 120).map((i) => i.cardId));
    return { total: wanted.length, cards };
  },

  /**
   * Find a card anywhere in the project by part of its name (accents don't matter): where it stands
   * in this round, or the round it was left behind in.
   */
  async findCards(id: number | string, q: string): Promise<{ total: number; found: { card: Card; d: Decision | null; round: number; here: boolean }[] }> {
    const p = await getReady(id);
    const bare = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const needle = bare(q.trim());
    if (needle.length < 2) return { total: 0, found: [] };
    const hits = new Map<string, Rc>();
    for (let r = p.currentRound; r >= 1; r--) {
      for (const i of (await loadRound(p.id, r)).items) if (!hits.has(i.cardId) && bare(i.name).includes(needle)) hits.set(i.cardId, i);
    }
    const list = [...hits.values()].sort((a, b) => Number(bare(b.name).startsWith(needle)) - Number(bare(a.name).startsWith(needle)) || a.name.localeCompare(b.name));
    const shown = list.slice(0, 30);
    const cards = new Map((await getCards(shown.map((i) => i.cardId))).map((c) => [c.id, c]));
    return { total: list.length, found: shown.flatMap((i) => (cards.has(i.cardId) ? [{ card: cards.get(i.cardId)!, d: i.d, round: i.round, here: i.round === p.currentRound }] : [])) };
  },

  /** Close the current round; its kept cards become the next round's pool. */
  async nextRound(id: number | string): Promise<Project> {
    const p = await getReady(id);
    const mem = await loadRound(p.id, p.currentRound);
    const bad = await getBad();
    const s = computeState(p, mem.items, bad);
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
    p.lastActivityAt = t;
    p.state = computeState(p, pool, bad);
    const tx = (await getDb()).transaction(['projects', 'rc'], 'readwrite');
    for (const r of pool) void tx.objectStore('rc').put(r);
    void tx.objectStore('projects').put(p);
    await tx.done;
    return toProject(p, p.state);
  },

  /**
   * ManaBox-style decklist: "1 Card Name" per line under "// SECTION" headers
   * (commander first, then each card type). Basic lands are not part of it.
   * Cards with a chosen printing name it as "(SET) number", which ManaBox imports.
   */
  async exportDeck(id: number | string) {
    const p = await getReady(id);
    const { items } = await loadRound(p.id, p.currentRound);
    const s = computeState(p, items, await getBad());
    const kept = items.filter((i) => (s.deckFromPool ? true : i.d === 'keep'));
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
      if (lines.length) sections.push([`// ${cat.toUpperCase()}`, ...lines].join('\n'));
    }
    return {
      text: sections.join('\n\n'),
      count: kept.length + s.commanderCount,
      deckSize: DECK_SIZE,
      openSlots: Math.max(0, s.target - kept.length),
      complete: s.complete,
      fileName: `${p.name.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'deck'}.txt`,
    };
  },

  // ---------- final round: printings ----------

  /** The finished deck's cards (commander first) and the printings picked so far. */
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

  async deckCards(id: number | string) {
    const p = await getReady(id);
    const { s, ids } = await deckOf(p);
    const cards = await getCards(ids);
    const order = new Map(ids.map((cid, i) => [cid, i]));
    cards.sort((a, b) => order.get(a.id)! - order.get(b.id)!);
    return { cards, commanderId: p.commanderId, picks: p.printings ?? {}, complete: s.complete };
  },

  /** Every paper printing of a card, fetched once per app session. */
  printingsOf(oracleId: string): Promise<Printing[]> {
    let hit = printingCache.get(oracleId);
    if (!hit) {
      hit = fetchPrintings(oracleId);
      printingCache.set(oracleId, hit);
      hit.catch(() => printingCache.delete(oracleId));
    }
    return hit;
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

  /**
   * Current price of each picked printing in the deck (USD, from Scryfall), and the
   * total. Cards marked foil use the foil (or etched) price.
   */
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
    return { lines, total, unpriced, missing: ids.length - picked.length };
  },

  /** The global bad-cards list, newest first. */
  async bad(offset = 0) {
    const all = (await (await getDb()).getAll('bad')) as { cardId: string; addedAt: string }[];
    all.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
    return { total: all.length, cards: await getCards(all.slice(offset, offset + 120).map((b) => b.cardId)) };
  },

  async removeBad(cardId: string) {
    await (await getDb()).delete('bad', cardId);
    (await getBad()).delete(cardId);
    return { ok: true as const };
  },

  // ---------- backup (shared by every app: see shared/store.ts) ----------
  exportBackup,
  importBackup,
  storageInfo,
};

// Every method that changes saved data reports it, so the automatic backup can follow.
for (const k of [
  'updateProject', 'deleteProject', 'swipe', 'undo', 'startShuffle', 'setPrinting', 'setPriorities', 'setArt', 'reorder', 'nextRound', 'removeBad', 'importBackup',
] as const) {
  const fn = api[k] as (...a: any[]) => Promise<unknown>;
  (api as any)[k] = async (...a: any[]) => {
    const r = await fn(...a);
    notifyChange();
    return r;
  };
}

// Restores (shared/store.ts) re-download missing card texts through Scryfall and reset the round caches.
setCardFetcher(fetchByOracleIds);
onRestored(() => { roundCache.clear(); badSet = null; });
