import assert from 'node:assert/strict';
import { phone, type Phone, test } from './phone';

const { THIS_APP, LEGACY } = await openApp().import('/shared/app.ts');
const OWN: string = THIS_APP.collections.find((c: string) => !c.startsWith('cache:'))!;
const CACHE: string = THIS_APP.collections.find((c: string) => c.startsWith('cache:'))!;

const card = (pid: number, cardId: string, d: string | null, more: object = {}) => ({ pid, round: 1, cardId, name: `Card ${cardId}`, cat: 'Creature', pos: 1, d, ...more });
const project = (id: number, more: object = {}) => ({ id, name: `Project ${id}`, query: 't:elf', builder: null, format: null, commanderId: null, sort: 'random', status: 'ready', load: { fetched: 1, total: 1, error: null }, rounds: [{ number: 1, status: 'active', startedAt: 'x', closedAt: null }], currentRound: 1, createdAt: '2026-12-01', lastActivityAt: null, state: null, ...more });

/** Puts something on the phone, as this app keeps it. */
async function fill(p: Phone, n = 3) {
  const db = await p.load('/shared/db.ts');
  await db.putMany(OWN, Array.from({ length: n }, (_, i) => ({ id: `r${i}`, n: i })));
  await db.put(CACHE, { id: 'answer', at: '2027-01-19' });
  if (LEGACY) {
    const d = await (await p.load('/shared/store.ts')).getDb();
    await d.put('projects', project(1));
    await d.put('rc', card(1, 'x', 'keep'));
    await d.put('rc', card(1, 'y', null));
    await d.add('log', { pid: 1, round: 1, cardId: 'x', prev: null, d: 'keep' });
  }
}
/** All that is on the phone, to compare. */
async function all(p: Phone) {
  const d = await (await p.load('/shared/store.ts')).getDb();
  const out: Record<string, unknown[]> = {};
  for (const s of ['projects', 'rc', 'log', 'items']) out[s] = (await d.getAll(s)).map(({ seq: _s, ...r }: any) => r).filter((r: any) => r.id !== 'answer');
  return out;
}
/** An app that fetches nothing after a restore. */
const store = async (p: Phone) => {
  const s = await p.load('/shared/store.ts');
  s.onRestore(async () => null);
  return s;
};

test('a snapshot brings everything back on a new phone, without what can be fetched again', async () => {
  let p = phone();
  await fill(p);
  const before = await all(p);
  const s = await store(p);
  const snap = JSON.parse(await s.unpack(await s.pack(JSON.stringify(await s.buildSnapshot('dev')))));
  assert.ok(!JSON.stringify(snap).includes('answer'));

  p = phone();
  await (await store(p)).restoreSnapshot(snap);
  assert.deepEqual(await all(p), before);
});

test('every collection of this app is in it, and nothing else that lies beside them', async () => {
  const p = phone(), db = await p.load('/shared/db.ts'), s = await store(p);
  const own: string[] = THIS_APP.collections.filter((c: string) => !c.startsWith('cache:'));
  assert.equal(await s.countProjects(), 0);
  assert.deepEqual((await s.buildSnapshot('dev')).items, []);
  for (const c of own) await db.putMany(c, [{ id: 'main', from: c }, { id: 'b', n: 2 }]);
  await db.putMany(CACHE, [{ id: 'answer' }, { id: 'another' }]);
  await db.put('of-another-app', { id: 'x' }); // as in Magic's database, which once held them all
  const names = (xs: { col: string; id: string }[]) => xs.map((x) => `${x.col}/${x.id}`).sort(), want = own.flatMap((c) => [`${c}/b`, `${c}/main`]).sort();
  assert.deepEqual(names((await s.buildSnapshot('dev')).items), want);
  assert.equal(await s.countProjects(), want.length);
  await s.exportBackup();
  assert.deepEqual(names(JSON.parse(await (p.files[0] as File).text()).items), want);
});

test('a backup file does the same', async () => {
  let p = phone();
  await fill(p);
  const before = await all(p);
  await (await store(p)).exportBackup();
  const file = p.files[0] as File;

  p = phone();
  const r = await (await store(p)).importBackup(file);
  assert.equal(r.projects, LEGACY ? 1 : 0);
  assert.deepEqual(await all(p), before);
});

test('a restore takes the place of what was there, not of what can be fetched again', async () => {
  const p = phone();
  await fill(p, 3);
  const s = await store(p);
  const snap = await s.buildSnapshot('dev');
  const db = await p.load('/shared/db.ts');
  await db.put(OWN, { id: 'later', n: 9 });
  await s.restoreSnapshot(snap);
  assert.deepEqual((await db.list(OWN)).map((r: { id: string }) => r.id), ['r0', 'r1', 'r2']);
  assert.equal((await db.list(CACHE)).length, 1);
});

test('a backup with a record that cannot be stored leaves everything as it was', async () => {
  const p = phone();
  await fill(p, 3);
  const before = await all(p);
  const s = await store(p);
  const good = await s.buildSnapshot('dev');
  const items = [...good.items, { col: OWN, id: 'broken', n: () => 1 }]; // the last one: all others are already on their way
  await assert.rejects(s.restoreSnapshot({ ...good, items: [{ col: OWN, id: 'new' }, ...items] }));
  assert.deepEqual(await all(p), before);
  if (LEGACY) {
    await assert.rejects(s.restoreSnapshot({ ...good, projects: [], rc: [[1, 1, undefined, 0, null, 'x', 'y']] }));
    assert.deepEqual(await all(p), before);
  }
});

test('a phone that gives out halfway leaves everything as it was', async () => {
  const p = phone();
  await fill(p, 5);
  const before = await all(p);
  const s = await store(p);
  const snap = await s.buildSnapshot('dev');
  const { put } = IDBObjectStore.prototype;
  let n = 0;
  IDBObjectStore.prototype.put = function (...a) { if (++n === 4) throw new DOMException('no room', 'QuotaExceededError'); return put.apply(this, a); };
  try { await assert.rejects(s.restoreSnapshot(snap), /This phone is full/); } finally { IDBObjectStore.prototype.put = put; }
  assert.equal(n, 4);
  assert.deepEqual(await all(p), before);
});

test('a backup and a restore open a connection the phone dropped again', async () => {
  const p = phone();
  await fill(p);
  const s = await store(p);
  const before = await all(p);
  const drop = async () => (await s.getDb()).close(); // what iOS does while the app sleeps
  await drop();
  const snap = await s.buildSnapshot('dev');
  assert.equal(snap.items.length, 3);
  await drop();
  await s.putLocalSnapshots([{ id: 'latest', savedAt: 'x', projects: 0, reviewed: 0, data: 'y' }]);
  await drop();
  assert.equal((await s.listLocalSnapshots()).length, 1);
  await drop();
  assert.ok(await s.countProjects());
  await drop();
  await s.exportBackup();
  await fill(p, 5);
  await drop();
  await s.restoreSnapshot(snap);
  assert.deepEqual(await all(p), before);
  await drop();
  await s.importBackup(await p.files[0].text());
  assert.deepEqual(await all(p), before);
});

test('another app’s backup, a newer one and a wrong file are refused, and change nothing', async () => {
  const p = phone();
  await fill(p);
  const before = await all(p);
  const s = await store(p);
  const base = { app: 'sort-the-multiverse', version: 2, savedAt: 'x', device: 'd', projects: [], rc: [], log: [], bad: [] };
  await assert.rejects(s.restoreSnapshot({ ...base, items: [{ col: 'someone-else', id: 'a' }] }), /nothing of this app/);
  await assert.rejects(s.importBackup(JSON.stringify({ ...base, version: 3, items: [{ col: OWN, id: 'a' }] })), /newer version/);
  await assert.rejects(s.importBackup('{"hello":1}'), /not a backup/);
  await assert.rejects(s.importBackup('a shopping list'), /not a valid backup/);
  await assert.rejects(s.restoreSnapshot({ ...base, projects: undefined }), /not a valid backup/);
  assert.deepEqual(await all(p), before);
});

test('a backup of the old all-in-one app gives each app its own part', async () => {
  const p = phone();
  const s = await store(p);
  await s.importBackup(JSON.stringify({
    app: 'sort-the-multiverse', version: 1, projects: [project(4)], cards: [], rc: [card(4, 'x', 'bad')], bad: [{ id: 'x' }],
    log: [{ seq: 1, pid: 4, round: 1, cardId: 'x', prev: null, d: 'bad', badAdded: true }],
    items: [{ col: OWN, id: 'mine' }, { col: 'someone-else', id: 'theirs' }, { col: CACHE, id: 'answer' }],
  }));
  const d = await s.getDb();
  assert.deepEqual((await d.getAll('items')).map((i: { id: string }) => i.id), ['mine']);
  assert.equal(await d.count('projects'), LEGACY ? 1 : 0);
  if (LEGACY) { // Bad was retired: it is Cut
    assert.equal((await d.getAll('rc'))[0].d, 'cut');
    assert.equal((await d.getAll('log'))[0].d, 'cut');
    assert.equal(await d.count('bad'), 0);
  }
});

test('a database from an older version keeps its records', async () => {
  const p = phone();
  const { openDB } = await import('idb');
  const { DB_NAME } = await p.load('/shared/app.ts');
  const old = await openDB(DB_NAME, 3, {
    upgrade(d) {
      d.createObjectStore('projects', { keyPath: 'id', autoIncrement: true });
      d.createObjectStore('cards', { keyPath: 'id' });
      const rc = d.createObjectStore('rc', { keyPath: ['pid', 'round', 'cardId'] });
      rc.createIndex('pid', 'pid');
      const log = d.createObjectStore('log', { keyPath: 'seq', autoIncrement: true });
      log.createIndex('pr', ['pid', 'round']);
      d.createObjectStore('bad', { keyPath: 'id' });
      d.createObjectStore('snapshots', { keyPath: 'id' });
      d.createObjectStore('items', { keyPath: ['col', 'id'] }).createIndex('col', 'col');
    },
  });
  await old.put('items', { col: OWN, id: 'a', n: 1 });
  await old.put('rc', card(1, 'x', 'bad'));
  await old.put('rc', card(1, 'y', 'keep'));
  await old.put('bad', { id: 'x' });
  old.close();
  const db = await p.load('/shared/db.ts');
  assert.deepEqual(await db.list(OWN), [{ id: 'a', n: 1 }]);
  const d = await (await store(p)).getDb();
  assert.deepEqual((await d.getAll('rc')).map((r: { d: string }) => r.d), ['cut', 'keep']);
  assert.equal(await d.count('bad'), 0);
});

test('an app that holds only another app’s old records counts as empty', async () => {
  const p = phone();
  const s = await store(p);
  await (await s.getDb()).put('items', { col: 'someone-else', id: 'a' });
  assert.equal(await s.countProjects(), 0);
  await fill(p, 2);
  assert.equal(await s.countProjects(), LEGACY ? 3 : 2);
});
