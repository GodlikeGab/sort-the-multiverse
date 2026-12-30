/**
 * Automatic backups. Nothing here needs the user to do anything once set up.
 *
 * Every swipe is already written to the phone's storage immediately. On top of
 * that, shortly after any change this module:
 *   1. keeps a snapshot on the device (latest + one per day), which protects
 *      against a bad update or an accidental delete, and
 *   2. if the user connected GitHub, uploads the same snapshot to a secret gist
 *      in their own account, which protects against a lost, reset or wiped phone.
 *
 * A snapshot holds decisions, not card texts or images; those are re-downloaded
 * from Scryfall on restore.
 */
import { useSyncExternalStore } from 'react';
import { GIST_FILE, GIST_LABEL, lsKey } from './app';
import { localDay } from './day';
import {
  buildSnapshot, countProjects, getLocalSnapshot, hasData, listLocalSnapshots, pack, putLocalSnapshots,
  restoreSnapshot, setChangeListener, unpack, type Snapshot,
} from './store';

const API = 'https://api.github.com';
const QUIET_MS = 20_000; // back up this long after the last change…
const MAX_WAIT_MS = 90_000; // …but never wait longer than this while changes keep coming
const BURST = 40; // …or more than this many changes
const CHECK_MS = 15 * 60_000; // an upload needs to know that GitHub held nothing newer this recently
const RETRY_MS = 2 * 60_000; // a lost connection is tried again after this long
const MUCH = 4; // from this many records on, losing more than half of them at once is taken for lost storage
const LOST = 1e9; // stands for "what was uploaded last" once a loss was seen: every upload waits for the owner's choice, however often the app is opened and whatever is added meanwhile

const ls = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
  del: (k: string) => { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};

export function deviceId() {
  let id = ls.get('stm.device');
  if (!id) {
    id = Math.random().toString(36).slice(2, 10);
    ls.set('stm.device', id);
  }
  return id;
}

interface CloudConfig { token: string; gistId: string }
const cloudConfig = (): CloudConfig | null => {
  try { return JSON.parse(ls.get(lsKey('cloud')) ?? 'null'); } catch { return null; }
};

export interface BackupStatus {
  cloud: boolean; // GitHub connected
  lastLocal: string | null;
  lastCloud: string | null;
  busy: boolean;
  pending: boolean; // changes not backed up yet
  since: number; // when the oldest of them was made (0 = none)
  error: string | null; // last cloud error
  /** The error is only a lost connection: it is tried again by itself. */
  soft: boolean;
  /** GitHub refused the token: only a new one helps. */
  refused: boolean;
  /**
   * Automatic uploads wait for a choice: another device uploaded a newer backup, or this phone
   * suddenly holds much less than it last uploaded (`shrunk`), as if its storage had been lost.
   */
  conflict: { savedAt: string; shrunk?: boolean } | null;
}

const waiting = ls.get(lsKey('dirty')) === '1';
let status: BackupStatus = {
  cloud: !!cloudConfig(),
  lastLocal: ls.get(lsKey('lastLocal')),
  lastCloud: ls.get(lsKey('lastCloud')),
  busy: false,
  pending: waiting,
  since: waiting ? Number(ls.get(lsKey('dirtySince'))) || Date.now() : 0,
  error: null,
  soft: false,
  refused: false,
  conflict: null,
};
const listeners = new Set<() => void>();
function setStatus(patch: Partial<BackupStatus>) {
  status = { ...status, ...patch };
  listeners.forEach((l) => l());
}
export function useBackupStatus(): BackupStatus {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => status,
  );
}

/** Something to see to: a choice to make, a refusal, or changes that have waited a day for a copy off the phone. Losing the connection for a while is not. */
export const needsLook = (st: BackupStatus) =>
  (st.cloud ? !!st.conflict || (!!st.error && (!st.soft || (st.since > 0 && Date.now() - st.since > 86400_000))) : !!st.error); // without GitHub the phone's own copy is the only one

// ---------- GitHub (a secret gist in the user's own account) ----------

/** No connection: nothing is wrong, the upload only has to wait. */
class Offline extends Error {}
class Refused extends Error {}
const failed = (err: unknown) => setStatus({ error: err instanceof Error ? err.message : String(err), soft: err instanceof Offline, refused: err instanceof Refused });
/** Nothing went wrong. */
const FINE = { error: null, soft: false, refused: false } as const;

async function gh(token: string, path: string, init: RequestInit = {}): Promise<any> {
  const lineLost = () => new Offline('Could not reach GitHub. It will be tried again.');
  let res: Response;
  try {
    res = await fetch(API + path, {
      signal: AbortSignal.timeout(60_000), // one that never answers would hold up every later backup
      ...init,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
  } catch { throw lineLost(); }
  if (res.status === 401) throw new Refused('GitHub rejected the access token. It may have expired; create a new one.');
  if (res.status === 403 || res.status === 404 || res.status === 429) {
    const body: any = await res.json().catch(() => ({}));
    if (res.status === 429 || /rate limit/i.test(body?.message ?? '')) throw new Offline('GitHub asked to wait a little. It will be tried again.');
    throw new Error(`GitHub refused the request (${body?.message ?? res.status}). The token needs the "gist" permission.`);
  }
  if (res.status >= 500) throw new Offline('GitHub is not answering right now. It will be tried again.');
  if (!res.ok) throw new Error(`GitHub returned an error (${res.status}).`);
  return res.json().catch(() => { throw lineLost(); }); // the connection went halfway through the answer
}

const describe = (savedAt: string) => `${GIST_LABEL} | device ${deviceId()} | ${savedAt}`;
function parseDescription(d: string | null | undefined) {
  const m = /^(.+) \| device (\S+) \| (\S+)$/.exec(d ?? '');
  if (m && m[1] !== GIST_LABEL) return null;
  return m ? { device: m[2], savedAt: m[3] } : null;
}

async function uploadTo(cfg: CloudConfig, packed: string, savedAt: string) {
  await gh(cfg.token, `/gists/${cfg.gistId}`, {
    method: 'PATCH',
    body: JSON.stringify({ description: describe(savedAt), files: { [GIST_FILE]: { content: packed } } }),
  });
}

const readSnapshot = (packed: string): Promise<Snapshot> => unpack(packed).then((t) => JSON.parse(t) as Snapshot).catch(() => { throw new Error('That backup can’t be read. Nothing was changed.'); });

async function downloadFrom(cfg: CloudConfig): Promise<{ packed: string; meta: ReturnType<typeof parseDescription> }> {
  const gist = await gh(cfg.token, `/gists/${cfg.gistId}`);
  const file = gist.files?.[GIST_FILE];
  if (!file) throw new Error('The backup file is missing from your GitHub gist.');
  let packed: string = file.content;
  if (file.truncated) {
    const whole = await fetch(file.raw_url, { signal: AbortSignal.timeout(60_000) }).then((r) => (r.ok ? r.text() : null)).catch(() => null);
    if (whole === null) throw new Offline('Could not download the backup from GitHub. Try again in a moment.');
    packed = whole;
  }
  return { packed, meta: parseDescription(gist.description) };
}

// ---------- the backup cycle ----------

let timer = 0;
let firstDirtyAt = 0;
let changes = 0;
let running: Promise<void> | null = null;

/** Remembers, over restarts too, that something here is not in the backup yet, and since when. */
function keepWaiting() {
  const since = status.since || Date.now();
  ls.set(lsKey('dirty'), '1');
  ls.set(lsKey('dirtySince'), String(since));
  if (!status.pending) setStatus({ pending: true, since });
}
function markDirty() {
  changes++;
  if (!firstDirtyAt) firstDirtyAt = Date.now();
  keepWaiting();
  clearTimeout(timer);
  const waited = Date.now() - firstDirtyAt;
  const delay = changes >= BURST || waited >= MAX_WAIT_MS ? 500 : Math.min(QUIET_MS, MAX_WAIT_MS - waited);
  timer = window.setTimeout(() => void backupNow(), delay);
}

/** How much a snapshot holds: decisions made, projects, and the other apps' records. */
const sizeOf = (snap: Snapshot) => snap.projects.length + (snap.items?.length ?? 0) + snap.rc.reduce((n, r) => n + (r[4] ? 1 : 0), 0);
/** How much the last upload held. */
const sent = () => Number(ls.get(lsKey('lastSize')) ?? 0);
let less = 0; // an upload under way must not write down how much there was before the delete
/** Called when something is deleted or replaced on purpose, so that the next upload is not taken for a loss. A loss already seen stays one until the owner has chosen. */
export const expectLess = () => { less++; if (sent() < LOST) ls.del(lsKey('lastSize')); };
/** This phone holds far less than it uploaded, as if its storage had been lost: nothing goes over that backup until the owner has chosen. */
const lost = () => { ls.set(lsKey('lastSize'), String(LOST)); setStatus({ conflict: { savedAt: status.lastCloud ?? '', shrunk: true } }); };
/** The owner has chosen. */
const chosen = () => { less++; ls.del(lsKey('lastSize')); setStatus({ conflict: null }); };

/** What a gist holds until the first backup: GitHub takes no empty file. */
const NEW_GIST = 'empty';
/** Whether a gist holds a backup. Without a readable label (changed by hand on GitHub) it still does, unless it was only just made. */
const holdsBackup = (gist: any) => !!parseDescription(gist.description) || (gist.files?.[GIST_FILE]?.size ?? 0) > NEW_GIST.length;

/** When GitHub was last seen to hold nothing that did not come from here. */
let checkedAt = 0;
async function lookAtCloud(cfg: CloudConfig) {
  const gist = await gh(cfg.token, `/gists/${cfg.gistId}`), meta = parseDescription(gist.description);
  // Another device's, unless it is the very one this phone was restored from. Not "newer than ours": two clocks never agree.
  const foreign = meta ? meta.device !== deviceId() && meta.savedAt !== status.lastCloud : holdsBackup(gist);
  checkedAt = foreign ? 0 : Date.now();
  if (foreign) setStatus({ conflict: { savedAt: meta?.savedAt ?? '' } });
}

/** Runs one backup cycle now. Safe to call at any time; calls never overlap. */
export function backupNow(): Promise<void> {
  if (running) return running.then(() => (status.pending ? backupNow() : undefined));
  clearTimeout(timer);
  const seen = changes, told = less;
  running = (async () => {
    setStatus({ busy: true });
    try {
      const snap = await buildSnapshot(deviceId());
      const packed = await pack(JSON.stringify(snap));
      const reviewed = snap.rc.reduce((n, r) => n + (r[4] ? 1 : 0), 0);
      const meta = { savedAt: snap.savedAt, projects: snap.projects.length, reviewed, data: packed };
      // 1. On the device: the latest snapshot plus one per day. A phone too full for it still uploads.
      const kept = !hasData(snap) ? null : await (async () => {
        const recs = [{ id: 'latest', ...meta }, { id: `day:${localDay()}`, ...meta }];
        // A project disappeared since the last snapshot: keep that one aside, in case it was a mistake.
        const prev = await getLocalSnapshot('latest');
        if (prev && prev.projects > meta.projects) recs.push({ ...prev, id: `safety:${prev.savedAt}` });
        await putLocalSnapshots(recs);
        ls.set(lsKey('lastLocal'), snap.savedAt);
        setStatus({ lastLocal: snap.savedAt, ...(!status.cloud && FINE) });
        return null;
      })().catch(() => new Error('This phone could not keep a copy of its own: it may be full.'));
      // 2. Off the device, if connected. An empty app never overwrites a backup, and neither does a
      //    phone that has not looked lately, or one that has just lost most of what it held.
      const cfg = cloudConfig(), size = sizeOf(snap);
      let safe = !cfg && !kept; // without GitHub, a change the phone could not copy goes on waiting
      if (cfg && !paused() && (hasData(snap) ? sent() >= MUCH && size < sent() / 2 : sent() > 0)) lost();
      if (cfg && !paused() && hasData(snap)) {
        if (!navigator.onLine) throw new Offline('Offline. The backup will upload when you are back online.');
        if (Date.now() - checkedAt > CHECK_MS) await lookAtCloud(cfg);
        if (!paused()) {
          await uploadTo(cfg, packed, snap.savedAt);
          ls.set(lsKey('lastCloud'), snap.savedAt);
          if (told === less) ls.set(lsKey('lastSize'), String(size));
          setStatus({ lastCloud: snap.savedAt, ...FINE });
          safe = true;
        }
      }
      if (safe && seen === changes) {
        ls.del(lsKey('dirty'));
        ls.del(lsKey('dirtySince'));
        firstDirtyAt = 0;
        changes = 0;
        setStatus({ pending: false, since: 0 });
      }
      if (kept) throw kept;
    } catch (err) {
      failed(err);
      if (status.soft && navigator.onLine) timer = window.setTimeout(() => void backupNow(), RETRY_MS);
    } finally {
      setStatus({ busy: false });
      running = null;
    }
  })();
  return running;
}
const paused = () => !!status.conflict;

/** True once a month while much is kept on this phone and nowhere else. */
export async function onlyHere() {
  if (status.cloud || Date.now() - Number(ls.get(lsKey('nudged')) ?? 0) < 30 * 86400_000 || (await countProjects()) < 45) return false;
  ls.set(lsKey('nudged'), String(Date.now()));
  return true;
}

/** How the backup stands at this moment. */
export const statusNow = () => status;

/** Starts automatic backups. Call once when the app opens. */
export function initAutosave() {
  setChangeListener(markDirty);
  // Leaving the app is the last chance to save; phones may close it at any time afterwards.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { if (status.pending) void backupNow(); }
    else if (Date.now() - checkedAt > CHECK_MS) void checkCloud(); // back after a while: anything new there?
  });
  window.addEventListener('online', () => void (status.pending ? backupNow() : checkCloud()));
  if (status.pending) window.setTimeout(() => void backupNow(), 3000);
  void checkCloud();
  // Nothing here, though this phone had uploaded something: its storage was lost. Offer the copy at once, and again until it is seen to.
  if (status.cloud && sent() >= LOST) lost();
  else if (status.cloud && sent() > 0) void countProjects().then((n) => { if (!n) lost(); }).catch(() => {});
}

/** Notices when another device has uploaded a newer backup, so we never overwrite it blindly. */
async function checkCloud() {
  const cfg = cloudConfig();
  if (!cfg || !navigator.onLine || status.conflict) return;
  try {
    await lookAtCloud(cfg);
    if (!status.pending) setStatus({ ...FINE });
  } catch (err) { failed(err); }
}

// ---------- actions for the Data page ----------

export type ConnectResult =
  | { kind: 'connected' } // a backup was uploaded and read back
  | { kind: 'found'; savedAt: string | null }; // an existing backup is waiting; nothing was overwritten

/** Links a GitHub account. The token is stored only on this device. */
export async function connectCloud(token: string): Promise<ConnectResult> {
  token = token.trim();
  if (!token) throw new Error('Paste the access token first.');
  let existing: any;
  for (let page = 1, full = true; full && !existing; page++) { // someone with many gists: the backup may lie far back
    const gists: any[] = await gh(token, `/gists?per_page=100&page=${page}`);
    existing = gists.find((g) => g.files?.[GIST_FILE]);
    full = gists.length === 100;
  }
  const localProjects = await countProjects();

  if (existing) {
    const cfg = { token, gistId: existing.id as string };
    ls.set(lsKey('cloud'), JSON.stringify(cfg));
    const meta = parseDescription(existing.description);
    if (holdsBackup(existing) && (localProjects === 0 || meta?.device !== deviceId())) {
      // Never overwrite a backup made elsewhere: let the user choose.
      setStatus({ cloud: true, ...FINE, conflict: { savedAt: meta?.savedAt ?? '' } });
      return { kind: 'found', savedAt: meta?.savedAt ?? null };
    }
    setStatus({ cloud: true, ...FINE, conflict: null });
  } else {
    const created = await gh(token, '/gists', {
      method: 'POST',
      body: JSON.stringify({ description: GIST_LABEL, public: false, files: { [GIST_FILE]: { content: NEW_GIST } } }),
    });
    ls.set(lsKey('cloud'), JSON.stringify({ token, gistId: created.id }));
    chosen(); // nothing there to lose
    setStatus({ cloud: true, ...FINE });
  }

  if (localProjects > 0) {
    keepWaiting();
    await backupNow();
    if (status.error) throw new Error(status.error);
    if (status.conflict) return { kind: 'found', savedAt: status.conflict.savedAt };
    // Read it back, so "connected" means a restore would really work.
    const { packed } = await downloadFrom(cloudConfig()!);
    if ((await readSnapshot(packed)).app !== 'sort-the-multiverse') throw new Error('The uploaded backup could not be read back.');
  }
  return { kind: 'connected' };
}

export function disconnectCloud() {
  ls.del(lsKey('cloud'));
  ls.del(lsKey('lastCloud'));
  setStatus({ cloud: false, lastCloud: null, ...FINE, conflict: null });
}

/**
 * Sets the current state aside before something replaces it (a restore or an
 * import), so that a restore can itself be undone from the snapshot list.
 */
export async function preserveCurrent() {
  expectLess();
  const snap = await buildSnapshot(deviceId());
  if (!hasData(snap)) return;
  const reviewed = snap.rc.reduce((n, r) => n + (r[4] ? 1 : 0), 0);
  await putLocalSnapshots([{
    id: `safety:${snap.savedAt}`, savedAt: snap.savedAt, projects: snap.projects.length, reviewed,
    data: await pack(JSON.stringify(snap)),
  }]);
}

/** Backs up at once, and says so only when it is true. */
export async function backupByHand() {
  await backupNow();
  if (status.error) throw new Error(status.error);
  if (status.conflict) throw new Error('Nothing was uploaded: choose below which copy to keep.');
  if (!(await countProjects())) throw new Error('There is nothing on this phone to back up yet.');
}

/** Replaces this device's data with the GitHub backup. */
export async function restoreFromCloud(onProgress?: (done: number, total: number) => void) {
  const cfg = cloudConfig();
  if (!cfg) throw new Error('GitHub is not connected.');
  const { packed, meta } = await downloadFrom(cfg);
  const snap = await readSnapshot(packed);
  const result = await restoreSnapshot(snap, onProgress, preserveCurrent);
  ls.set(lsKey('lastCloud'), meta?.savedAt ?? snap.savedAt);
  chosen();
  setStatus({ lastCloud: meta?.savedAt ?? snap.savedAt, ...FINE });
  await backupNow(); // from now on this device owns the backup
  return result;
}

/** Keeps this device's data and overwrites the GitHub backup with it. */
export async function keepThisDevice() {
  if (!(await countProjects())) throw new Error('There is nothing on this phone to keep. The backup on GitHub stays as it is.');
  chosen();
  checkedAt = Date.now(); // the choice has been made: this phone's data goes up as it is
  keepWaiting();
  await backupNow();
  if (status.error) throw new Error(status.error);
}

export { listLocalSnapshots };

/** Replaces this device's data with one of the snapshots kept on the device. */
export async function restoreLocal(id: string, onProgress?: (done: number, total: number) => void) {
  const rec = await getLocalSnapshot(id);
  if (!rec) throw new Error('That snapshot no longer exists.');
  return restoreSnapshot(await readSnapshot(rec.data), onProgress, preserveCurrent);
}

