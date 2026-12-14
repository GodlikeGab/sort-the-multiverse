/**
 * Moving data from the old all-in-one app (the site root) into the separate apps.
 *
 * On an iPhone every home-screen app keeps its own storage, so a new app starts empty.
 * Three ways in, all ending in the same filtered restore (shared/store.ts keeps only the
 * collections this app owns):
 *   1. automatically, when this app can see the old database (same browser storage:
 *      a desktop browser, or Safari tabs before installing);
 *   2. copy in the old app (Data → Move to the separate apps), paste in the new one;
 *   3. a backup file, or the old app's GitHub backup.
 */
import { openDB } from 'idb';
import { APP_ID, appInfo, LEGACY, lsKey, ownsCollection, type AppInfo } from './app';
import { deviceId, preserveCurrent } from './autosave';
import { buildSnapshot, getDb, isCache, pack, restoreSnapshot, type HubItem, type Snapshot } from './store';

const ls = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
};

/** Collections that only hold something once the owner has used the app (seeded settings do not count). */
const REAL: Record<string, string[]> = {
  games: ['games', 'setup'],
  sports: ['sportsettings'],
  health: ['workouts', 'runs', 'mealweeks', 'food'],
  organization: ['calevents'],
};

/** Whether this app already holds the owner's own data. */
export async function hasOwnData(): Promise<boolean> {
  if (LEGACY) return true;
  const db = await getDb();
  for (const col of REAL[APP_ID] ?? []) if ((await db.countFromIndex('items', 'col', col)) > 0) return true;
  return false;
}

/** True once data was brought over, or the owner chose to start fresh. */
export const moveSettled = () => LEGACY || ls.get(lsKey('moved')) != null;
export const settleMove = (how: string) => ls.set(lsKey('moved'), `${how} ${new Date().toISOString()}`);

// ---------- 1. automatically, from the old database when this browser can see it ----------

export async function autoCopyFromHub(): Promise<number> {
  if (LEGACY || moveSettled() || (await hasOwnData())) return 0;
  const dbs = await indexedDB.databases?.().catch(() => []) ?? [];
  if (!dbs.some((d) => d.name === 'sort-the-multiverse')) return 0; // never create it by opening it
  const old = await openDB('sort-the-multiverse');
  try {
    if (!old.objectStoreNames.contains('items')) return 0;
    const items = ((await old.getAll('items')) as HubItem[]).filter((i) => !isCache(i.col) && ownsCollection(i.col));
    if (!items.length) return 0;
    await restoreSnapshot({ app: 'sort-the-multiverse', version: 2, deviceId: deviceId(), savedAt: new Date().toISOString(), projects: [], rc: [], log: [], bad: [], items });
    settleMove('auto');
    return items.length;
  } finally {
    old.close();
  }
}

// ---------- 2. copy in the old app, paste in the new one ----------

/** One app's part of this device's data, packed into text (gzip + base64). */
export async function sliceText(app: AppInfo['id']): Promise<{ text: string; count: number }> {
  const snap = await buildSnapshot(deviceId());
  const cols = appInfo(app).collections;
  const items = (snap.items ?? []).filter((i) => cols.includes(i.col));
  const slice: Snapshot = app === 'magic' ? snap : { ...snap, projects: [], rc: [], log: [], bad: [], items };
  return { text: await pack(JSON.stringify(slice)), count: app === 'magic' ? snap.projects.length : items.length };
}

/**
 * Copies one app's data to the clipboard. Safari only allows a copy during the tap itself,
 * so the text is handed over as a promise (ClipboardItem) where the browser supports it.
 */
export async function copySlice(app: AppInfo['id']): Promise<number> {
  const work = sliceText(app);
  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    await navigator.clipboard.write([new ClipboardItem({ 'text/plain': work.then((r) => new Blob([r.text], { type: 'text/plain' })) })]);
  } else {
    await navigator.clipboard.writeText((await work).text);
  }
  return (await work).count;
}

/** Brings pasted or uploaded data in (a slice, a full backup file or its text). */
export async function bringIn(textOrFile: string | File) {
  const { importBackup } = await import('./store');
  await preserveCurrent();
  const r = await importBackup(textOrFile);
  settleMove('import');
  return r;
}
