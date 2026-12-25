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
import { openDB, type IDBPDatabase } from 'idb';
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
export function getDb() {
  dbPromise ??= (async () => {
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
    });
    // Ask the browser not to evict this data when the device runs low on space.
    void navigator.storage?.persist?.().catch(() => {});
    // A download that was running when the app was closed can't continue.
    for (const p of (await db.getAll('projects')) as ProjectRec[]) {
      if (p.status === 'loading') {
        p.status = 'error';
        p.load.error = 'The download was interrupted. Retry to fetch the cards again.';
        await db.put('projects', p);
      }
    }
    return db;
  })();
  return dbPromise;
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

/** Magic registers how to re-download card texts after a restore, and what to reset afterwards. */
let cardFetcher: ((ids: string[], onProgress: (done: number, total: number) => void) => Promise<Card[]>) | null = null;
export function setCardFetcher(fn: typeof cardFetcher) { cardFetcher = fn; }
const restoredHooks: (() => void)[] = [];
export function onRestored(fn: () => void) { restoredHooks.push(fn); }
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

/** True when a snapshot holds anything worth keeping. */
export const hasData = (snap: Snapshot) => snap.projects.length > 0 || (snap.items?.length ?? 0) > 0;

export async function buildSnapshot(deviceId: string): Promise<Snapshot> {
  const db = await getDb();
  const tx = db.transaction(['projects', 'rc', 'log', 'bad', 'items']);
  const [projects, rc, log, bad, items] = await Promise.all([
    tx.objectStore('projects').getAll() as Promise<ProjectRec[]>,
    tx.objectStore('rc').getAll() as Promise<Rc[]>,
    tx.objectStore('log').getAll() as Promise<LogRec[]>,
    tx.objectStore('bad').getAll() as Promise<{ cardId: string; addedAt: string }[]>,
    tx.objectStore('items').getAll() as Promise<HubItem[]>,
  ]);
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
    items: items.filter((i) => !isCache(i.col) && ownsCollection(i.col)),
  };
}

/** Replaces all progress on this device with a snapshot, then re-downloads any card texts it lacks. */
export async function restoreSnapshot(snap: Snapshot, onProgress: (done: number, total: number) => void = () => {}) {
  if (snap?.app !== 'sort-the-multiverse' || snap.version !== 2 || !Array.isArray(snap.rc)) fail('That is not a valid backup.');
  const db = await getDb();
  // Each app restores only its own part: Magic's projects in Magic, and the "items"
  // collections this app owns (a backup of the old all-in-one app can be loaded into any app).
  if (!LEGACY) snap = { ...snap, projects: [], rc: [], log: [], bad: [], items: snap.items?.filter((i) => ownsCollection(i.col)) };
  const tx = db.transaction(['projects', 'rc', 'log', 'bad'], 'readwrite');
  if (LEGACY) for (const s of ['projects', 'rc', 'log', 'bad'] as const) void tx.objectStore(s).clear();
  for (const p of snap.projects) {
    // A download cannot resume inside a restored copy.
    void tx.objectStore('projects').put(p.status === 'loading' ? { ...p, status: 'error', load: { ...p.load, error: 'The download was interrupted. Retry to fetch the cards again.' } } : p);
  }
  for (const [pid, round, cardId, pos, d, name, cat, newAt] of snap.rc) {
    const rec: Rc = { pid, round, cardId, name, cat, pos, d: d ? D_NAME[d] : null };
    if (newAt) rec.newAt = newAt;
    void tx.objectStore('rc').put(rec);
  }
  for (const [pid, round, cardId, prev, d, , batch] of snap.log) {
    const rec: LogRec = { pid, round, cardId, prev: prev ? D_NAME[prev] : null, d: D_NAME[d] };
    if (batch) rec.batch = batch;
    void tx.objectStore('log').add(rec);
  }
  // The global bad list is retired: backups that still have one leave it out.
  await tx.done;
  // The `items` collections: replaced only when the backup has them (older backups do not).
  if (Array.isArray(snap.items)) {
    const itx = db.transaction('items', 'readwrite');
    let cur = await itx.store.openCursor();
    while (cur) {
      const col = (cur.value as HubItem).col;
      if (!isCache(col) && ownsCollection(col)) void cur.delete();
      cur = await cur.continue();
    }
    for (const i of snap.items) if (ownsCollection(i.col)) void itx.store.put(i);
    await itx.done;
    window.dispatchEvent(new Event('stm:hub'));
  }
  restoredHooks.forEach((f) => f());

  // Card texts and images are not in the snapshot: fetch the ones this device does not have.
  const names = new Map<string, string>();
  for (const r of snap.rc) names.set(r[2], r[5]);
  const needed = new Set<string>(names.keys());
  for (const p of snap.projects) if (p.commanderId) needed.add(p.commanderId);
  for (const [cardId] of snap.bad) needed.add(cardId);
  const have = new Set((await db.getAllKeys('cards')) as string[]);
  const missing = [...needed].filter((id) => !have.has(id));
  if (missing.length && cardFetcher) {
    const cards = await cardFetcher(missing, onProgress);
    const got = new Set(cards.map((c) => c.id));
    const ctx = db.transaction('cards', 'readwrite');
    for (const c of cards) void ctx.store.put(c);
    // Anything Scryfall could not return still gets a name-only card, so no decision is lost.
    for (const id of missing) {
      if (got.has(id)) continue;
      void ctx.store.put({
        id, name: names.get(id) ?? 'Unknown card', manaCost: null, cmc: 0, colors: [], colorIdentity: [],
        typeLine: '', oracleText: '', power: null, toughness: null, loyalty: null, rarity: null, setName: null,
        prices: { usd: null, eur: null }, edhrecRank: null, images: { normal: null, large: null, artCrop: null },
        backImages: null, faces: null, scryfallUri: null,
      } satisfies Card);
    }
    await ctx.done;
  }
  changeListener();
  return { projects: snap.projects.length, cardsFetched: missing.length };
}

/** A packed snapshot kept on the device. */
export interface LocalSnapshot { id: string; savedAt: string; projects: number; reviewed: number; data: string }

export async function putLocalSnapshots(recs: LocalSnapshot[], keepDays = 5) {
  const db = await getDb();
  const tx = db.transaction('snapshots', 'readwrite');
  for (const r of recs) void tx.store.put(r);
  const days = ((await tx.store.getAllKeys()) as string[]).filter((k) => k.startsWith('day:')).sort();
  for (const k of days.slice(0, Math.max(0, days.length - keepDays))) void tx.store.delete(k);
  // Snapshots set aside before a delete or restore: keep the three newest.
  const safety = ((await tx.store.getAllKeys()) as string[]).filter((k) => k.startsWith('safety:')).sort();
  for (const k of safety.slice(0, Math.max(0, safety.length - 3))) void tx.store.delete(k);
  await tx.done;
}
export async function listLocalSnapshots(): Promise<Omit<LocalSnapshot, 'data'>[]> {
  const all = (await (await getDb()).getAll('snapshots')) as LocalSnapshot[];
  return all.map(({ data: _data, ...meta }) => meta).sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}
export async function getLocalSnapshot(id: string) {
  return (await (await getDb()).get('snapshots', id)) as LocalSnapshot | undefined;
}
/** How many projects and hub records exist (caches excluded): zero means an empty app. */
export async function countProjects() {
  const db = await getDb();
  const items = ((await db.getAll('items')) as HubItem[]).filter((i) => !isCache(i.col)).length;
  return (await db.count('projects')) + items;
}


/** Saves everything to a file, e.g. before changing phones. */
export async function exportBackup() {
  const db = await getDb();
  const data: Record<string, unknown> = { app: 'sort-the-multiverse', version: 1, exportedAt: now() };
  for (const s of STORES) {
    const rows = await db.getAll(s);
    data[s] = s === 'items' ? (rows as HubItem[]).filter((i) => !isCache(i.col) && ownsCollection(i.col)) : rows;
  }
  const name = LEGACY ? 'sort-the-multiverse' : `${THIS_APP.id}-backup`;
  const d = new Date();
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  download(`${name}-${day}.json`, JSON.stringify(data));
  try { localStorage.setItem(lsKey('lastBackup'), now()); } catch { /* ignore */ }
}

/** Replaces everything on this device with the contents of a backup file. */
export async function importBackup(file: File | string) {
  let data: any;
  try {
    const text = typeof file === 'string' ? file : await file.text();
    data = JSON.parse(await unpack(text.trim()));
  } catch { fail('That file is not a valid backup.'); }
  if (data?.app !== 'sort-the-multiverse' || !Array.isArray(data.projects)) fail('That file is not a Sort the Multiverse backup.');
  if (data.version === 2) return { projects: (await restoreSnapshot(data)).projects };
  const db = await getDb();
  const tx = db.transaction([...STORES], 'readwrite');
  for (const s of STORES) {
    // A file made before December 2026 has no "items": leave them as they are.
    if (!Array.isArray(data[s])) continue;
    if (s === 'items') continue; // below, so only this app's collections are replaced
    if (!LEGACY) continue; // Magic's part belongs to Magic only
    void tx.objectStore(s).clear();
    if (s === 'bad') continue; // retired
    for (const rec of data[s]) {
      if (s === 'rc' && rec.d === 'bad') rec.d = 'cut';
      if (s === 'log') { if (rec.d === 'bad') rec.d = 'cut'; if (rec.prev === 'bad') rec.prev = 'cut'; rec.badAdded = false; }
      void tx.objectStore(s).put(rec);
    }
  }
  await tx.done;
  if (Array.isArray(data.items)) {
    const itx = db.transaction('items', 'readwrite');
    let cur = await itx.store.openCursor();
    while (cur) {
      const col = (cur.value as HubItem).col;
      if (!isCache(col) && ownsCollection(col)) void cur.delete();
      cur = await cur.continue();
    }
    for (const i of data.items as HubItem[]) if (ownsCollection(i.col) && !isCache(i.col)) void itx.store.put(i);
    await itx.done;
  }
  restoredHooks.forEach((f) => f());
  window.dispatchEvent(new Event('stm:hub'));
  changeListener();
  return { projects: data.projects.length as number };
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
