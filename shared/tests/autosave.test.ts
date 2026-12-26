/** The rules of the automatic backup (shared/CLAUDE.md, "Never change these rules"). */
import assert from 'node:assert/strict';
import { github } from './github';
import { phone, type Phone, test } from './phone';

const { THIS_APP, GIST_FILE } = await openApp().import('/shared/app.ts');
const OWN: string = THIS_APP.collections.find((c: string) => !c.startsWith('cache:'))!;
const rows = (n: number, from = 0) => Array.from({ length: n }, (_, i) => ({ id: `r${from + i}`, n: i }));

/** The app opened on a phone, with its backup running. */
async function opened(p: Phone, hub?: ReturnType<typeof github>) {
  hub?.on(p);
  const save = await p.load('/shared/autosave.ts');
  const db = await p.load('/shared/db.ts');
  (await p.load('/shared/store.ts')).onRestore(async () => null);
  save.initAutosave();
  p.busy = () => save.statusNow().busy;
  await p.quiet();
  return { save, db };
}
const held = async (hub: ReturnType<typeof github>, p: Phone) => {
  const { unpack } = await p.load('/shared/store.ts');
  return JSON.parse(await unpack(hub.gists[0].files[GIST_FILE].content)).items.map((i: { id: string }) => i.id);
};

test('every change is in a snapshot on the phone soon after, and when leaving the app', async () => {
  const p = phone();
  const { db, save } = await opened(p);
  await db.put(OWN, { id: 'a' });
  assert.equal((await save.listLocalSnapshots()).length, 0);
  await p.pass(21_000);
  assert.deepEqual((await save.listLocalSnapshots()).map((s: { id: string }) => s.id).sort(), ['day:2027-01-20', 'latest']);
  await db.put(OWN, { id: 'b' });
  Object.assign(document, { visibilityState: 'hidden' });
  document.dispatchEvent(new Event('visibilitychange'));
  await p.quiet();
  assert.equal(save.statusNow().pending, false);
});

test('five days and three safety copies are kept, no more', async () => {
  const p = phone('2027-01-10T20:30'); // evening: the day is the one on the wall, not tomorrow
  const { db, save } = await opened(p);
  for (let d = 10; d < 18; d++) {
    p.at(`2027-01-${d}T20:30`);
    await db.put(OWN, { id: `r${d}` });
    await save.preserveCurrent();
    await save.backupNow();
  }
  const ids = (await save.listLocalSnapshots()).map((s: { id: string }) => s.id);
  assert.deepEqual(ids.filter((i: string) => i.startsWith('day:')).sort(), [13, 14, 15, 16, 17].map((d) => `day:2027-01-${d}`));
  assert.equal(ids.filter((i: string) => i.startsWith('safety:')).length, 3);
});

test('a snapshot can be put back, and what was there before it too', async () => {
  const p = phone();
  const { db, save } = await opened(p);
  await db.putMany(OWN, rows(3));
  await save.backupNow();
  await db.remove(OWN, 'r0');
  await save.restoreLocal('latest');
  assert.equal((await db.list(OWN)).length, 3);
  const safety = (await save.listLocalSnapshots()).find((s: { id: string }) => s.id.startsWith('safety:'))!;
  await save.restoreLocal(safety.id);
  assert.equal((await db.list(OWN)).length, 2);
});

test('connecting to GitHub uploads, reads back, and then follows every change', async () => {
  const p = phone(), hub = github();
  const { db, save } = await opened(p, hub);
  await db.putMany(OWN, rows(3));
  assert.deepEqual(await save.connectCloud(' ghp_right '), { kind: 'connected' });
  assert.equal(hub.uploads, 1);
  await db.put(OWN, { id: 'later' });
  await p.pass(21_000);
  assert.equal(hub.uploads, 2);
  assert.deepEqual(await held(hub, p), ['later', 'r0', 'r1', 'r2']);
  assert.equal(save.statusNow().pending, false);
});

test('changes that keep coming do not put the upload off for ever', async () => {
  const p = phone(), hub = github();
  const { db, save } = await opened(p, hub);
  await db.put(OWN, { id: 'a' });
  await save.connectCloud('ghp_right');
  for (let i = 0; i < 12; i++) { await db.put(OWN, { id: `r${i}` }); await p.pass(10_000); }
  assert.ok(hub.uploads >= 2);
});

test('an empty app never uploads, and is offered the backup instead', async () => {
  const hub = github();
  const old = await opened(phone(), hub);
  await old.db.putMany(OWN, rows(40));
  await old.save.connectCloud('ghp_right');

  const p = phone();
  const { db, save } = await opened(p, hub);
  assert.equal((await save.connectCloud('ghp_right')).kind, 'found');
  await save.backupNow();
  assert.equal(hub.uploads, 1);
  assert.equal(save.needsLook(save.statusNow()), true);
  await save.restoreFromCloud();
  assert.equal((await db.list(OWN)).length, 40);
  assert.equal(save.statusNow().conflict, null);
  await db.put(OWN, { id: 'new' });
  await p.pass(21_000);
  assert.ok((await held(hub, p)).includes('new')); // from now on this phone owns the backup
});

test('another device’s backup is never overwritten without a choice', async () => {
  const hub = github();
  const a = phone();
  const one = await opened(a, hub);
  await one.db.putMany(OWN, rows(3));
  await one.save.connectCloud('ghp_right');

  const p = phone();
  const two = await opened(p, hub);
  await two.db.putMany(OWN, rows(5, 10));
  assert.equal((await two.save.connectCloud('ghp_right')).kind, 'found');
  await two.db.put(OWN, { id: 'more' });
  await p.pass(60_000);
  assert.deepEqual(await held(hub, p), ['r0', 'r1', 'r2']);
  await two.save.keepThisDevice();
  assert.equal((await held(hub, p)).length, 6);
});

test('a backup another device made meanwhile is noticed before an upload', async () => {
  const p = phone(), hub = github();
  const { db, save } = await opened(p, hub);
  await db.putMany(OWN, rows(3));
  await save.connectCloud('ghp_right');
  hub.gists[0].description = hub.gists[0].description.replace(/device \S+ \| \S+$/, 'device other | 2027-01-20T15:00:00.000Z');
  p.at('2027-01-20T11:00'); // the last look is two hours old
  await db.put(OWN, { id: 'x' });
  await p.pass(21_000);
  assert.equal(hub.uploads, 1);
  assert.equal(save.statusNow().conflict.savedAt, '2027-01-20T15:00:00.000Z');
});

test('a backup whose label was changed by hand is still a backup', async () => {
  const p = phone(), hub = github();
  hub.gists.push({ id: 'g1', description: 'my stuff', files: { [GIST_FILE]: { content: 'gz:something' } } });
  const { db, save } = await opened(p, hub);
  await db.put(OWN, { id: 'a' });
  assert.equal((await save.connectCloud('ghp_right')).kind, 'found');
  assert.equal(hub.uploads, 0);
});

test('a phone that lost most of what it held asks before it uploads', async () => {
  const p = phone(), hub = github();
  const { db, save } = await opened(p, hub);
  await db.putMany(OWN, rows(40));
  await save.connectCloud('ghp_right');
  for (let i = 0; i < 25; i++) await db.remove(OWN, `r${i}`);
  await p.pass(21_000);
  assert.equal(hub.uploads, 1);
  assert.equal(save.statusNow().conflict.shrunk, true);

  // Deleted on purpose: nothing to ask.
  const q = phone(), other = github();
  const two = await opened(q, other);
  await two.db.putMany(OWN, rows(40));
  await two.save.connectCloud('ghp_right');
  two.save.expectLess();
  for (let i = 0; i < 25; i++) await two.db.remove(OWN, `r${i}`);
  await q.pass(21_000);
  assert.equal(other.uploads, 2);
});

test('a phone whose storage was wiped offers the backup as soon as it opens', async () => {
  const p = phone(), hub = github();
  const { db, save } = await opened(p, hub);
  await db.putMany(OWN, rows(40));
  await save.connectCloud('ghp_right');
  indexedDB.deleteDatabase((await p.load('/shared/app.ts')).DB_NAME);
  const { IDBFactory } = await import('fake-indexeddb');
  (globalThis as any).indexedDB = new IDBFactory();
  p.reopen();
  const again = await opened(p, hub);
  assert.equal(again.save.statusNow().conflict.shrunk, true);
  await again.save.restoreFromCloud();
  assert.equal((await again.db.list(OWN)).length, 40);
});

test('a lost connection is nothing to worry about: the upload follows by itself', async () => {
  const p = phone(), hub = github();
  const { db, save } = await opened(p, hub);
  await db.put(OWN, { id: 'a' });
  await save.connectCloud('ghp_right');
  hub.down = true;
  await db.put(OWN, { id: 'b' });
  await p.pass(21_000);
  assert.equal(save.statusNow().soft, true);
  assert.equal(save.needsLook(save.statusNow()), false);
  hub.down = false;
  await p.pass(121_000);
  assert.deepEqual(await held(hub, p), ['a', 'b']);
  assert.equal(save.statusNow().error, null);

  p.online = false;
  await db.put(OWN, { id: 'c' });
  await p.pass(21_000);
  p.reopen(); // closed and opened again: the change still waits for its upload
  const again = await opened(p, hub);
  assert.equal(again.save.statusNow().pending, true);
  p.online = true;
  window.dispatchEvent(new Event('online'));
  await p.quiet();
  assert.deepEqual(await held(hub, p), ['a', 'b', 'c']);
});

test('a refused token says so at once', async () => {
  const p = phone(), hub = github();
  const { db, save } = await opened(p, hub);
  await assert.rejects(save.connectCloud('ghp_wrong'));
  await db.put(OWN, { id: 'a' });
  await save.connectCloud('ghp_right');
  hub.refuse = true;
  await db.put(OWN, { id: 'b' });
  await p.pass(21_000);
  assert.equal(save.statusNow().refused, true);
  assert.equal(save.needsLook(save.statusNow()), true);
});

test('a request GitHub never answers does not hold the next backup up', async () => {
  const p = phone(), hub = github();
  const { db, save } = await opened(p, hub);
  await db.put(OWN, { id: 'a' });
  await save.connectCloud('ghp_right');
  const web = p.web, { timeout } = AbortSignal;
  AbortSignal.timeout = () => AbortSignal.abort(new DOMException('too long', 'TimeoutError'));
  p.web = (_url, init: any) => new Promise((_ok, no) => { if (init.signal?.aborted) no(init.signal.reason); });
  await db.put(OWN, { id: 'b' });
  await save.backupNow();
  assert.equal(save.statusNow().soft, true);
  AbortSignal.timeout = timeout;
  p.web = web;
  await save.backupNow();
  assert.deepEqual(await held(hub, p), ['a', 'b']);
});

test('a phone too full for its own snapshot still uploads', async () => {
  const p = phone(), hub = github();
  const { db, save } = await opened(p, hub);
  await db.put(OWN, { id: 'a' });
  await save.connectCloud('ghp_right');
  await db.put(OWN, { id: 'b' });
  const { put } = IDBObjectStore.prototype;
  IDBObjectStore.prototype.put = function (...a) { if (this.name === 'snapshots') throw new DOMException('no room', 'QuotaExceededError'); return put.apply(this, a); };
  try { await save.backupNow(); } finally { IDBObjectStore.prototype.put = put; }
  assert.deepEqual(await held(hub, p), ['a', 'b']);
  assert.match(save.statusNow().error, /full/);
});

test('a restore that cannot be read changes nothing', async () => {
  const p = phone(), hub = github();
  const { db, save } = await opened(p, hub);
  await db.put(OWN, { id: 'a' });
  await save.connectCloud('ghp_right');
  hub.gists[0].files[GIST_FILE].content = 'gz:broken';
  await assert.rejects(save.restoreFromCloud(), /can’t be read/);
  assert.equal((await db.list(OWN)).length, 1);
});
