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

test('few records are worth as much as many: a phone that lost them asks, however often it is opened', async () => {
  const p = phone(), hub = github();
  const { db, save } = await opened(p, hub);
  await db.putMany(OWN, rows(3));
  await save.connectCloud('ghp_right');
  const { IDBFactory } = await import('fake-indexeddb');
  (globalThis as any).indexedDB = new IDBFactory();
  p.reopen();
  let again = await opened(p, hub);
  assert.equal(again.save.statusNow().conflict.shrunk, true);
  // The line is overlooked, and something new is written down: still nothing goes over the backup, today or later.
  await again.db.put(OWN, { id: 'new' });
  await p.pass(60_000);
  p.reopen();
  again = await opened(p, hub);
  again.save.expectLess(); // a delete meanwhile chooses nothing
  await again.db.putMany(OWN, rows(5, 20));
  await p.pass(60_000);
  assert.equal(hub.uploads, 1);
  assert.equal(again.save.statusNow().conflict.shrunk, true);
  await again.save.keepThisDevice();
  assert.equal(hub.uploads, 2);
  await again.db.put(OWN, { id: 'later' });
  await p.pass(21_000);
  assert.equal(hub.uploads, 3);
  p.reopen();
  assert.equal((await opened(p, hub)).save.statusNow().conflict, null);
});

test('most of a few lost at once asks too; one taken away does not', async () => {
  const p = phone(), hub = github();
  const { db, save } = await opened(p, hub);
  await db.putMany(OWN, rows(6));
  await save.connectCloud('ghp_right');
  await db.remove(OWN, 'r0');
  await p.pass(21_000);
  assert.equal(hub.uploads, 2);
  for (const i of [1, 2, 3]) await db.remove(OWN, `r${i}`);
  await p.pass(21_000);
  assert.equal(hub.uploads, 2);
  assert.equal(save.statusNow().conflict.shrunk, true);
  await db.putMany(OWN, rows(2, 30)); // more than half again, and opened anew: those three are still only in the backup
  p.reopen();
  const again = await opened(p, hub);
  await p.pass(21_000);
  assert.equal(hub.uploads, 2);
  await again.save.restoreFromCloud();
  assert.equal((await again.db.list(OWN)).length, 5);
});

test('a delete on purpose while an upload is under way is not taken for a loss after it', async () => {
  const p = phone(), hub = github();
  const { db, save } = await opened(p, hub);
  await db.putMany(OWN, rows(40));
  await save.connectCloud('ghp_right');
  await db.put(OWN, { id: 'more' });
  const { web } = p;
  let begun = () => {}, go = () => {};
  const started = new Promise<void>((ok) => { begun = ok; }), free = new Promise<void>((ok) => { go = ok; });
  p.web = async (url, init) => { if (init.method === 'PATCH') { begun(); await free; } return web(url, init); };
  const under = save.backupNow();
  await started;
  save.expectLess();
  for (let i = 0; i < 38; i++) await db.remove(OWN, `r${i}`);
  p.web = web;
  go();
  await under;
  await p.pass(21_000);
  assert.equal(save.statusNow().conflict, null);
  assert.deepEqual(await held(hub, p), ['more', 'r38', 'r39']);
});

test('another device’s backup is noticed whatever its clock says, and one without a readable label too', async () => {
  for (const label of ['LABEL | device other | 2027-01-19T08:00:00.000Z', 'my stuff']) {
    const p = phone(), hub = github();
    const { db, save } = await opened(p, hub);
    await db.putMany(OWN, rows(3));
    await save.connectCloud('ghp_right');
    hub.gists[0].description = label.replace('LABEL', hub.gists[0].description.split(' | ')[0]);
    p.at('2027-01-20T11:00');
    await db.put(OWN, { id: 'x' });
    await p.pass(21_000);
    assert.equal(hub.uploads, 1, label);
    assert.ok(save.statusNow().conflict, label);
    await save.keepThisDevice();
    assert.equal(hub.uploads, 2);
  }
});

test('the backup this phone was restored from is its own, also when the upload after it had to wait', async () => {
  const hub = github();
  const old = await opened(phone('2027-01-20T12:00'), hub);
  await old.db.putMany(OWN, rows(3));
  await old.save.connectCloud('ghp_right');

  const p = phone('2027-01-20T09:00'); // its clock is behind
  const { db, save } = await opened(p, hub);
  await save.connectCloud('ghp_right');
  const { web } = p;
  p.web = (url, init) => { if (init.method === 'PATCH') throw new TypeError('Failed to fetch'); return web(url, init); };
  await save.restoreFromCloud();
  p.web = web;
  p.at('2027-01-20T10:00');
  await db.put(OWN, { id: 'new' });
  await p.pass(130_000);
  assert.equal(save.statusNow().conflict, null);
  assert.deepEqual(await held(hub, p), ['new', 'r0', 'r1', 'r2']);
});

test('an answer from GitHub that breaks off is a lost connection, nothing worse', async () => {
  const p = phone(), hub = github();
  const { db, save } = await opened(p, hub);
  await db.put(OWN, { id: 'a' });
  await save.connectCloud('ghp_right');
  hub.torn = true;
  await db.put(OWN, { id: 'b' });
  await p.pass(21_000);
  assert.equal(save.statusNow().soft, true);
  assert.equal(save.needsLook(save.statusNow()), false);
  hub.torn = false;
  await p.pass(121_000);
  assert.equal(save.statusNow().error, null);
  assert.deepEqual(await held(hub, p), ['a', 'b']);
});

test('“backed up” is said only when it is', async () => {
  const p = phone(), hub = github();
  const { db, save } = await opened(p, hub);
  await save.connectCloud('ghp_right');
  await assert.rejects(save.backupByHand(), /nothing on this phone/);
  await assert.rejects(save.keepThisDevice(), /nothing on this phone/);
  assert.equal(hub.uploads, 0);
  await db.put(OWN, { id: 'a' });
  await save.backupByHand();
  assert.deepEqual(await held(hub, p), ['a']);
  hub.gists[0].description = hub.gists[0].description.replace(/device \S+/, 'device other').replace(/\S+$/, '2027-01-20T15:00:00.000Z');
  p.at('2027-01-20T11:00');
  await assert.rejects(save.backupByHand(), /choose/);
  hub.down = true;
  await assert.rejects(save.keepThisDevice(), /reach GitHub/);
});

test('an empty phone cannot be put over a backup', async () => {
  const hub = github();
  const old = await opened(phone(), hub);
  await old.db.putMany(OWN, rows(3));
  await old.save.connectCloud('ghp_right');
  const p = phone();
  const { db, save } = await opened(p, hub);
  await save.connectCloud('ghp_right');
  await assert.rejects(save.keepThisDevice(), /nothing on this phone/);
  await db.put(OWN, { id: 'first' }); // and the choice is still to be made
  await p.pass(60_000);
  assert.deepEqual(await held(hub, p), ['r0', 'r1', 'r2']);
});

test('without GitHub, a change the phone could not copy goes on waiting and is said', async () => {
  const p = phone();
  const { db, save } = await opened(p);
  const { put } = IDBObjectStore.prototype;
  IDBObjectStore.prototype.put = function (...a) { if (this.name === 'snapshots') throw new DOMException('no room', 'QuotaExceededError'); return put.apply(this, a); };
  try { await db.put(OWN, { id: 'a' }); await p.pass(21_000); } finally { IDBObjectStore.prototype.put = put; }
  assert.match(save.statusNow().error, /full/);
  assert.equal(save.statusNow().pending, true);
  assert.equal(save.needsLook(save.statusNow()), true);
  p.reopen(); // there is room again
  const again = await opened(p);
  await p.pass(4000);
  assert.equal((await again.save.listLocalSnapshots()).length, 2);
  assert.equal(again.save.statusNow().pending, false);
  await again.db.put(OWN, { id: 'b' });
  await p.pass(21_000);
  assert.equal(again.save.statusNow().error, null);
});

test('a backup that lies behind a hundred other gists is found', async () => {
  const p = phone(), hub = github();
  for (let i = 0; i < 130; i++) hub.gists.push({ id: `n${i}`, description: 'notes', files: { 'notes.txt': { content: 'x' } } });
  hub.gists.push({ id: 'mine', description: 'old', files: { [GIST_FILE]: { content: 'gz:something' } } });
  const { db, save } = await opened(p, hub);
  await db.put(OWN, { id: 'a' });
  assert.equal((await save.connectCloud('ghp_right')).kind, 'found');
  assert.equal(hub.gists.length, 131);
});

test('a wrong file or an empty backup pushes no safety copy out', async () => {
  const p = phone(), hub = github();
  const { db, save } = await opened(p, hub);
  const { importBackup } = await p.load('/shared/store.ts');
  const safe = async () => (await save.listLocalSnapshots()).filter((s: { id: string }) => s.id.startsWith('safety:')).length;
  await db.put(OWN, { id: 'a' });
  const base = { app: 'sort-the-multiverse', version: 1, projects: [], rc: [], log: [], bad: [] };
  for (const f of ['a shopping list', '{"hello":1}', JSON.stringify({ ...base, items: [{ col: 'someone-else', id: 'x' }] })]) await assert.rejects(importBackup(f, () => {}, save.preserveCurrent));
  assert.equal(await safe(), 0);
  await importBackup(JSON.stringify({ ...base, items: [{ col: OWN, id: 'b' }] }), () => {}, save.preserveCurrent);
  assert.equal(await safe(), 1);
  assert.deepEqual((await db.list(OWN)).map((r: { id: string }) => r.id), ['b']);
});
