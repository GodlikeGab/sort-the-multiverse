import assert from 'node:assert/strict';
import { phone, settle, test } from './phone';

const { THIS_APP } = await openApp().import('/shared/app.ts');
/** A collection of this app that is backed up, and one that is not. */
const OWN = THIS_APP.collections.find((c: string) => !c.startsWith('cache:'))!;
const CACHE = THIS_APP.collections.find((c: string) => c.startsWith('cache:'))!;

test('a record is stored, changed and taken away, and stays after the app is closed', async () => {
  const p = phone();
  const db = await p.load('/shared/db.ts');
  await db.put(OWN, { id: 'a', n: 1 });
  await db.putMany(OWN, [{ id: 'b', n: 2 }, { id: 'c', n: 3 }]);
  await db.remove(OWN, 'b');
  p.reopen();
  const again = await p.load('/shared/db.ts');
  assert.deepEqual(await again.list(OWN), [{ id: 'a', n: 1 }, { id: 'c', n: 3 }]);
  assert.deepEqual(await again.get(OWN, 'a'), { id: 'a', n: 1 });
  assert.equal(await again.get(OWN, 'b'), null);
});

test('two quick taps on one record both count', async () => {
  const p = phone();
  const db = await p.load('/shared/db.ts');
  const add = (x: string) => db.change(OWN, 'a', (now: { id: string; list: string[] } | null) => ({ id: 'a', list: [...(now?.list ?? []), x] }));
  await Promise.all(['1', '2', '3'].map(add));
  assert.deepEqual(await db.get(OWN, 'a'), { id: 'a', list: ['1', '2', '3'] });
});

test('a record taken away meanwhile is not brought back by a change', async () => {
  const p = phone();
  const db = await p.load('/shared/db.ts');
  await db.change(OWN, 'gone', (now: object | null) => now && { ...now, n: 9 });
  assert.equal(await db.get(OWN, 'gone'), null);
});

test('a connection the phone dropped while the app slept is opened again', async () => {
  const p = phone();
  const db = await p.load('/shared/db.ts');
  const { getDb } = await p.load('/shared/store.ts');
  await db.put(OWN, { id: 'a', n: 1 });
  (await getDb()).close(); // what iOS does, without a word to the page
  await db.put(OWN, { id: 'b', n: 2 });
  (await getDb()).close();
  assert.equal((await db.list(OWN)).length, 2);
});

test('a change the phone gave up halfway is made once more, a download given up is not', async () => {
  const p = phone();
  const db = await p.load('/shared/db.ts');
  const { steady } = await p.load('/shared/store.ts');
  const put = IDBObjectStore.prototype.put;
  let times = 1;
  IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...a: Parameters<typeof put>) { const r = put.apply(this, a); if (times-- > 0) this.transaction.abort(); return r; };
  try {
    await db.put(OWN, { id: 'a', n: 1 });
    assert.deepEqual(await db.get(OWN, 'a'), { id: 'a', n: 1 });
    times = 9;
    await assert.rejects(db.put(OWN, { id: 'b' }), /isn’t answering/);
  } finally { IDBObjectStore.prototype.put = put; }
  let asked = 0;
  await assert.rejects(steady(async () => { asked++; throw new DOMException('The user aborted a request.', 'AbortError'); }), /aborted a request/);
  assert.equal(asked, 1);
});

test('a full phone says so, and only about the owner’s own data', async () => {
  const p = phone();
  const db = await p.load('/shared/db.ts');
  await db.put(OWN, { id: 'a', n: 1 });
  const said: string[] = [];
  window.addEventListener('stm:storage', (e) => said.push((e as CustomEvent).detail));
  const { put } = IDBObjectStore.prototype;
  IDBObjectStore.prototype.put = () => { throw new DOMException('no room', 'QuotaExceededError'); };
  try {
    await db.put(CACHE, { id: 'x' }); // a fetched answer that cannot be kept: nothing to say
    assert.equal(said.length, 0);
    await assert.rejects(db.put(OWN, { id: 'a', n: 2 }), /full/);
    assert.equal(said.length, 1);
  } finally { IDBObjectStore.prototype.put = put; }
  assert.deepEqual(await db.get(OWN, 'a'), { id: 'a', n: 1 });
});

test('every change asks for a backup, a fetched answer does not', async () => {
  const p = phone();
  const store = await p.load('/shared/store.ts');
  const db = await p.load('/shared/db.ts');
  let n = 0;
  store.setChangeListener(() => n++);
  await db.put(CACHE, { id: 'x' });
  assert.equal(n, 0);
  await db.put(OWN, { id: 'a' });
  await db.change(OWN, 'a', (now: object) => ({ ...now, n: 1 }));
  await db.remove(OWN, 'a');
  assert.equal(n, 3);
});

test('fetched answers nobody asked for in weeks are dropped, the rest stays', async () => {
  const p = phone('2027-03-01T10:00');
  const db = await p.load('/shared/db.ts');
  await db.putMany(CACHE, [{ id: 'old', at: '2026-12-01T00:00:00Z' }, { id: 'new', at: '2027-02-20T00:00:00Z' }]);
  await db.put(OWN, { id: 'mine', at: '2026-01-01T00:00:00Z' });
  await db.putMany(CACHE, [{ id: 'day:1', at: '2027-02-25T00:00:00Z' }, { id: 'day:2', at: '2027-02-28T00:00:00Z' }]);
  db.tidyCache(CACHE, 45, /^day:/);
  await p.pass(13_000);
  assert.deepEqual((await db.list(CACHE)).map((r: { id: string }) => r.id), ['day:2', 'new']); // what is of a day goes after three
  assert.equal((await db.list(OWN)).length, 1);
  await settle();
});
