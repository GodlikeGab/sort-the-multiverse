/**
 * The storage engine every app uses: one IndexedDB database per app (see shared/app.ts),
 * automatic-backup snapshots, backup files and restores.
 *
 * Stores (the same in every app's database; Magic is the only app that fills the first five):
 *   projects  one record per Magic project (settings, rounds, cached progress)
 *   cards     every card a search has returned, by Scryfall oracle id
 *   rc        "round cards": one record per card per round, with its decision
 *   log       every decision change, so undo is unlimited and exact
 *   bad       the retired global bad-cards list (kept empty)
 *   items     every other app's records, by [collection, id] (see shared/db.ts)
 *   snapshots automatic local backups (see shared/autosave.ts)
 *
 * The backup format grew out of Sort the Multiverse, so its Magic record types live here too.
 */
import { openDB, type IDBPDatabase, type IDBPObjectStore } from 'idb';
import { localDay } from './day';
import type { Builder, Card, Decision, PrintingPick, ProjectState, SortKey } from './magic';
import { DB_NAME, LEGACY, lsKey, ownsCollection, THIS_APP } from './app';

export interface RoundMeta {
  number: number;
  status: 'active' | 'closed';
  startedAt: string;
  closedAt: string | null;
}
export interface ProjectRec {
  id: number;
  name: string;
  query: string;
  builder: Partial<Builder>;
  format: string | null;
  deckSize: number;
  commanderId: string | null;
  sort: SortKey;
  ignoreBad: boolean;
  basics: Record<string, number>;
  /** How many basic lands the deck is meant to have, set while sorting: the kept cards have that many places fewer. */
  lands?: number;
  currentRound: number;
  status: 'loading' | 'ready' | 'error';
  load: { fetched: number; total: number; error: string | null; warning?: string | null };
  createdAt: string;
  lastActivityAt: string | null;
  rounds: RoundMeta[];
  state: ProjectState | null; // cached so the home screen is instant
  scannedAt?: string | null; // last new-card check
  lastAdded?: { at: string; count: number; names: string[]; unbanned?: string[] } | null;
  /** The Commander ban list (news.ts `banKey`) at the last full check; a different list triggers another. */
  bansKey?: string;
  /** The daily-shuffle batch: random undecided cards dealt from the current round. */
  session?: { round: number; ids: string[]; startedAt: string } | null;
  /** New decisions made on one day (the latest day with any). */
  daily?: { date: string; n: number } | null;
  /** Days (local dates) on which the daily goal was met. */
  goalDays?: string[];
  /** New decisions per day (local dates), the last 60 days with any; kept since December 2026. */
  byDay?: Record<string, number>;
  /** Position in the owner's priority order; projects without one follow, most recent first. */
  priority?: number;
  /** Chosen project art (an art crop from Scryfall); absent = the commander's default art. */
  art?: { image: string; card?: string; label: string } | null;
  /** The printing picked for each card of the finished deck, by oracle id. */
  printings?: Record<string, PrintingPick>;
  /** What the deck is about, in the owner's own words. */
  tags?: string[];
  /** Your own notes on its cards, by oracle id. */
  notes?: Record<string, string>;
}
export interface Rc {
  pid: number;
  round: number;
  cardId: string;
  name: string;
  cat: string; // card type category, for filtering and grouping
  pos: number; // swipe order
  newAt?: string; // set when a new-card check added this card after the project was created
  d: Decision | null;
}
export interface LogRec {
  seq?: number;
  pid: number;
  round: number;
  cardId: string;
  prev: Decision | null;
  d: Decision;
  badAdded?: boolean; // old entries only: the swipe put the card on the retired bad list
  batch?: number; // entries sharing a batch id are undone together (written by the former Bulk tool)
}

export const STORES = ['projects', 'cards', 'rc', 'log', 'bad', 'items'] as const;
export const now = () => new Date().toISOString();
export const fail = (msg: string): never => { throw new Error(msg); };

let dbPromise: Promise<IDBPDatabase> | null = null;

/** The database, opened once. One that would not open, or that the phone has closed since, is opened afresh by the next use. */
export function getDb(): Promise<IDBPDatabase> {
  if (dbPromise) return dbPromise;
  const mine: Promise<IDBPDatabase> = openDatabase(() => { if (dbPromise === mine) dbPromise = null; });
  mine.catch(() => { if (dbPromise === mine) dbPromise = null; });
  return (dbPromise = mine);
}

/** The errors of a connection that is gone, or of a change that went with it: a phone may drop it while the app sleeps (iOS does). A download given up is an AbortError too, but no transaction. */
const dropped = (e: unknown) => e instanceof DOMException && (e.name === 'InvalidStateError' || e.name === 'UnknownError' || (e.name === 'AbortError' && /transaction|^AbortError$/i.test(e.message)));

/** What is said when the phone itself refuses. */
class Refused extends Error {}
const words = (e: unknown) => (e instanceof DOMException && e.name === 'QuotaExceededError' ? 'This phone is full, so that was not saved. Free some space, then try again.'
  : dropped(e) ? 'The phone’s storage isn’t answering. Close the app and open it again.' : null);

/**
 * Runs work on the database, and once more on a fresh connection when the old one turns out to be
 * gone. What was under way then was not saved, so doing it again does it once. `before` runs in between.
 */
async function held<T>(work: () => Promise<T>, before: () => void = () => {}): Promise<T> {
  try {
    return await work().catch(async (e) => {
      if (!dropped(e)) throw e;
      try { (await getDb()).transaction('items'); } catch { dbPromise = null; }
      before();
      return work();
    });
  } catch (e) {
    const why = words(e);
    throw why ? new Refused(why) : e;
  }
}

/** The same for what the owner does: the tap that led here already looked done, so the app says that it was not (boot.tsx). */
export async function steady<T>(work: () => Promise<T>, before?: () => void): Promise<T> {
  try { return await held(work, before); } catch (e) {
    if (e instanceof Refused) window.dispatchEvent(new CustomEvent('stm:storage', { detail: e.message }));
    throw e;
  }
}

const INTERRUPTED = 'The download was interrupted. Retry to fetch the cards again.';
let firstOpening = true;
async function openDatabase(closed: () => void) {
  // Version history: 1 = projects/cards/rc/log/bad, 2 = + snapshots (automatic local backups),
  // 3 = + items (the Games, Health and Sports sections; see shared/db.ts),
  // 4 = Bad cards retired: Bad decisions become Cut and the global bad list is emptied.
  const db = await openDB(DB_NAME, 4, {
    async upgrade(d, oldVersion, _newVersion, tx) {
      if (oldVersion < 2) d.createObjectStore('snapshots', { keyPath: 'id' });
      if (oldVersion < 3) d.createObjectStore('items', { keyPath: ['col', 'id'] }).createIndex('col', 'col');
      if (oldVersion >= 1 && oldVersion < 4) {
        let rc = await tx.objectStore('rc').openCursor();
        while (rc) {
          if (rc.value.d === 'bad') void rc.update({ ...rc.value, d: 'cut' });
          rc = await rc.continue();
        }
        let lg = await tx.objectStore('log').openCursor();
        while (lg) {
          const v = lg.value;
          if (v.d === 'bad' || v.prev === 'bad' || v.badAdded) {
            void lg.update({ ...v, d: v.d === 'bad' ? 'cut' : v.d, prev: v.prev === 'bad' ? 'cut' : v.prev, badAdded: false });
          }
          lg = await lg.continue();
        }
        void tx.objectStore('bad').clear();
      }
      if (oldVersion >= 1) return;
      d.createObjectStore('projects', { keyPath: 'id', autoIncrement: true });
      d.createObjectStore('cards', { keyPath: 'id' });
      d.createObjectStore('rc', { keyPath: ['pid', 'round', 'cardId'] });
      d.createObjectStore('log', { keyPath: 'seq', autoIncrement: true }).createIndex('pr', ['pid', 'round']);
      d.createObjectStore('bad', { keyPath: 'cardId' });
    },
    terminated: closed,
    // A newer version of the app, open beside this one, needs the database to itself.
    blocking: (_now, _next, e) => { (e.target as IDBDatabase).close(); closed(); },
  });
  // Ask the browser not to evict this data when the device runs low on space.
  void navigator.storage?.persist?.().catch(() => {});
  // A download that was running when the app was closed can't continue.
  const left = firstOpening ? ((await db.getAll('projects')) as ProjectRec[]) : [];
  firstOpening = false;
  for (const p of left) {
    if (p.status === 'loading') {
      p.status = 'error';
      p.load.error = INTERRUPTED;
      await db.put('projects', p);
    }
  }
  return db;
}

export function download(name: string, text: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// ---------- automatic backups (see autosave.ts) ----------

let changeListener: () => void = () => {};

type Progress = (done: number, total: number) => void;
/** What is still to be done once a backup has proved good and before it takes the place of what is here: a copy of that. */
type Before = () => Promise<unknown>;
/**
 * What an app still does after a restore: Magic forgets what it held in memory and fetches the card
 * texts, which a backup leaves out. May give a line to show with the result.
 */
let afterRestore: (onProgress: Progress) => Promise<string | null> = async () => null;
export function onRestore(fn: typeof afterRestore) { afterRestore = fn; }
/** autosave.ts registers here to hear about every saved change. */
export function setChangeListener(fn: () => void) { changeListener = fn; }
/** Call this after saving, so the automatic backup follows. */
export function notifyChange() { changeListener(); }

const D_CODE: Record<string, string> = { keep: 'k', cut: 'c', maybe: 'm', bad: 'b' };
// "b" (Bad) comes from backups made before Bad cards were retired: it is restored as Cut.
const D_NAME: Record<string, Decision> = { k: 'keep', c: 'cut', m: 'maybe', b: 'cut' };

/** Everything needed to rebuild all progress, without the card texts (those are re-downloaded). */
export interface Snapshot {
  app: 'sort-the-multiverse';
  version: 2;
  deviceId: string;
  savedAt: string;
  projects: ProjectRec[];
  rc: [number, number, string, number, string, string, string, string?][]; // pid, round, cardId, pos, decision, name, type, newAt
  log: [number, number, string, string, string, number, number][]; // pid, round, cardId, prev, decision, badAdded, batch
  bad: [string, string][]; // cardId, addedAt
  /** Games, Health and Sports data (caches excluded). Absent in backups made before the hub. */
  items?: HubItem[];
}

/** A record in the `items` store (see shared/db.ts). Collections named "cache:…" are never backed up. */
export interface HubItem { col: string; id: string; [key: string]: unknown }
export const isCache = (col: string) => col.startsWith('cache:');

/** The collections of this app that are backed up, as they are in storage: found by their names alone, so that the fetched answers beside them, many megabytes in time, are never read for a backup. */
type Items = IDBPObjectStore<unknown, string[], 'items', 'readonly'>;
async function ownCollections(items: Items): Promise<string[]> {
  const cols: string[] = [];
  let c = await items.index('col').openKeyCursor(null, 'nextunique');
  while (c) { const col = String(c.key); if (!isCache(col) && ownsCollection(col)) cols.push(col); c = await c.continue(); }
  return cols;
}
const ownItems = async (items: Items) => (await Promise.all((await ownCollections(items)).map((col) => items.index('col').getAll(col) as Promise<HubItem[]>))).flat();

/** True when a snapshot holds anything worth keeping. */
export const hasData = (snap: Snapshot) => snap.projects.length > 0 || (snap.items?.length ?? 0) > 0;

export async function buildSnapshot(deviceId: string): Promise<Snapshot> {
  const [projects, rc, log, bad, items] = await held(async () => {
    const tx = (await getDb()).transaction(['projects', 'rc', 'log', 'bad', 'items']);
    return Promise.all([
      tx.objectStore('projects').getAll() as Promise<ProjectRec[]>,
      tx.objectStore('rc').getAll() as Promise<Rc[]>,
      tx.objectStore('log').getAll() as Promise<LogRec[]>,
      tx.objectStore('bad').getAll() as Promise<{ cardId: string; addedAt: string }[]>,
      ownItems(tx.objectStore('items')),
    ]);
  });
  return {
    app: 'sort-the-multiverse', version: 2, deviceId, savedAt: now(),
    projects,
    rc: rc.map((r) => {
      const row: Snapshot['rc'][number] = [r.pid, r.round, r.cardId, r.pos, r.d ? D_CODE[r.d] : '', r.name, r.cat ?? 'Other'];
      if (r.newAt) row.push(r.newAt);
      return row;
    }),
    log: log.map((l) => [l.pid, l.round, l.cardId, l.prev ? D_CODE[l.prev] : '', D_CODE[l.d], l.badAdded ? 1 : 0, l.batch ?? 0]),
    bad: bad.map((b) => [b.cardId, b.addedAt]),
    items,
  };
}

interface MagicPart { projects: ProjectRec[]; rc: Rc[]; log: LogRec[]; cards: Card[] }

/**
 * Puts a backup's records in the place of what is here, all of them or none: a record the database
 * refuses, or an app closed halfway, leaves everything as it was. Each app takes only its own part:
 * Magic's projects in Magic, and the `items` collections this app owns (a backup of the old
 * all-in-one app can be loaded into any app).
 */
async function replaceWith(magic: MagicPart, items: HubItem[] | null, before: Before) {
  const own = (items ?? []).filter((i) => typeof i?.col === 'string' && (typeof i.id === 'string' || typeof i.id === 'number') && ownsCollection(i.col) && !isCache(i.col));
  // Another app's backup holds nothing of this one: restoring it would only empty the app.
  if (!own.length && !(LEGACY && magic.projects.length)) fail('That backup holds nothing of this app. Nothing was changed.');
  await before();
  await held(() => putInPlace(magic, items && own));
  window.dispatchEvent(new Event('stm:hub'));
}

async function putInPlace(magic: MagicPart, items: HubItem[] | null) {
  const tx = (await getDb()).transaction([...STORES], 'readwrite');
  const writes: Promise<unknown>[] = [tx.done];
  const put = (s: (typeof STORES)[number], v: object) => void writes.push(tx.objectStore(s).put(v));
  try {
    if (LEGACY) {
      for (const s of ['projects', 'rc', 'log', 'bad'] as const) writes.push(tx.objectStore(s).clear());
      // A download cannot resume inside a restored copy.
      for (const p of magic.projects) put('projects', p.status === 'loading' ? { ...p, status: 'error', load: { ...p.load, error: INTERRUPTED } } : p);
      for (const r of magic.rc) put('rc', r);
      for (const l of magic.log) put('log', l);
      for (const c of magic.cards) put('cards', c);
    }
    // Replaced only when the backup has them (those made before December 2026 do not).
    if (items) {
      let cur = await tx.objectStore('items').openCursor();
      while (cur) {
        const { col } = cur.value as HubItem;
        if (!isCache(col) && ownsCollection(col)) writes.push(cur.delete());
        cur = await cur.continue();
      }
      for (const i of items) put('items', i);
    }
    await Promise.all(writes);
  } catch (e) {
    try { tx.abort(); } catch { /* it already was */ }
    await Promise.allSettled(writes);
    throw e;
  }
}

/** Replaces all progress on this device with a snapshot. */
export async function restoreSnapshot(snap: Snapshot, onProgress: Progress = () => {}, before: Before = async () => {}) {
  if (snap?.app !== 'sort-the-multiverse' || snap.version !== 2 || !Array.isArray(snap.projects) || !Array.isArray(snap.rc) || !Array.isArray(snap.log)) fail('That is not a valid backup.');
  await replaceWith({
    projects: snap.projects,
    rc: snap.rc.map(([pid, round, cardId, pos, d, name, cat, newAt]) => ({ pid, round, cardId, name, cat, pos, d: d ? D_NAME[d] : null, ...(newAt ? { newAt } : {}) })),
    log: snap.log.map(([pid, round, cardId, prev, d, , batch]) => ({ pid, round, cardId, prev: prev ? D_NAME[prev] : null, d: D_NAME[d], ...(batch ? { batch } : {}) })),
    cards: [],
  }, Array.isArray(snap.items) ? snap.items : null, before);
  const note = await afterRestore(onProgress);
  changeListener();
  return { projects: snap.projects.length, note };
}

/** A packed snapshot kept on the device. */
export interface LocalSnapshot { id: string; savedAt: string; projects: number; reviewed: number; data: string }

export const putLocalSnapshots = (recs: LocalSnapshot[], keepDays = 5) => held(async () => {
  const tx = (await getDb()).transaction('snapshots', 'readwrite');
  for (const r of recs) void tx.store.put(r);
  const days = ((await tx.store.getAllKeys()) as string[]).filter((k) => k.startsWith('day:')).sort();
  for (const k of days.slice(0, Math.max(0, days.length - keepDays))) void tx.store.delete(k);
  // Snapshots set aside before a delete or restore: keep the three newest.
  const safety = ((await tx.store.getAllKeys()) as string[]).filter((k) => k.startsWith('safety:')).sort();
  for (const k of safety.slice(0, Math.max(0, safety.length - 3))) void tx.store.delete(k);
  await tx.done;
});
export async function listLocalSnapshots(): Promise<Omit<LocalSnapshot, 'data'>[]> {
  const all = (await held(async () => (await getDb()).getAll('snapshots'))) as LocalSnapshot[];
  return all.map(({ data: _data, ...meta }) => meta).sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}
export async function getLocalSnapshot(id: string) {
  return (await held(async () => (await getDb()).get('snapshots', id))) as LocalSnapshot | undefined;
}
/** How many projects and records of this app exist (caches excluded): zero means an empty app. */
export const countProjects = () => held(async () => {
  const tx = (await getDb()).transaction(['projects', 'items']), items = tx.objectStore('items');
  const [projects, own] = await Promise.all([tx.objectStore('projects').count(), ownCollections(items).then((cols) => Promise.all(cols.map((col) => items.index('col').count(col))))]);
  return projects + own.reduce((n, x) => n + x, 0);
});

/** Saves everything to a file, e.g. before changing phones. */
export async function exportBackup() {
  const data: Record<string, unknown> = { app: 'sort-the-multiverse', version: 1, exportedAt: now() };
  for (const s of STORES) {
    data[s] = await held(async () => (s === 'items' ? ownItems((await getDb()).transaction('items').store as unknown as Items) : (await getDb()).getAll(s)));
  }
  const name = LEGACY ? 'sort-the-multiverse' : `${THIS_APP.id}-backup`;
  download(`${name}-${localDay()}.json`, JSON.stringify(data));
  try { localStorage.setItem(lsKey('lastBackup'), now()); } catch { /* ignore */ }
}

/** Replaces everything on this device with the contents of a backup file. */
export async function importBackup(file: File | string, onProgress: Progress = () => {}, before: Before = async () => {}) {
  let data: any;
  try {
    const text = typeof file === 'string' ? file : await file.text();
    data = JSON.parse(await unpack(text.trim()));
  } catch { fail('That file is not a valid backup.'); }
  if (data?.app !== 'sort-the-multiverse' || !Array.isArray(data.projects) || !Array.isArray(data.rc) || !Array.isArray(data.log)) fail('That file is not a backup of this app.');
  if (data.version === 2) return restoreSnapshot(data, onProgress, before);
  if (data.version !== 1) fail('That file comes from a newer version of the app. Get the newest version first (App version, below).');
  const was = (d: string | null) => (d === 'bad' ? 'cut' : d) as Decision | null; // Bad was retired: it is Cut
  await replaceWith({
    projects: data.projects, cards: data.cards ?? [],
    rc: data.rc.map((r: Rc) => ({ ...r, d: was(r.d) })),
    log: data.log.map(({ badAdded: _b, ...l }: LogRec) => ({ ...l, d: was(l.d), prev: was(l.prev) })),
  }, Array.isArray(data.items) ? data.items : null, before);
  const note = await afterRestore(onProgress);
  changeListener();
  return { projects: data.projects.length as number, note };
}

/** Whether the browser has promised to keep this data. */
export async function storageInfo() {
  const persisted = (await navigator.storage?.persisted?.().catch(() => false)) ?? false;
  const est = await navigator.storage?.estimate?.().catch(() => undefined);
  return { persisted, usedMb: est?.usage ? est.usage / 1048576 : null };
}

// ---------- packing (gzip + base64 keeps uploads and copied text small) ----------

export async function pack(text: string): Promise<string> {
  if (typeof CompressionStream === 'undefined') return text;
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return 'gz1:' + btoa(bin);
}

export async function unpack(packed: string): Promise<string> {
  if (!packed.startsWith('gz1:')) return packed;
  const bin = atob(packed.slice(4).replace(/\s+/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).text();
}
