/** What comes from the internet and is kept: a page shows it at once, and has today's as soon as that is here. */
import assert from 'node:assert/strict';
import { phone, test } from '../../../shared/tests/phone';

test('an old copy is given at once, the new one takes its place, and out of reach the old one stays', async () => {
  const p = phone('2026-12-30T10:00');
  const { cached, onRenewed } = (await p.load('/apps/magic/news.ts')) as typeof import('../news');
  let now = 'old', asked = 0, told = 0;
  const load = async () => { asked++; if (now === 'down') throw new Error('offline'); return now; }, get = (force = false) => cached('x', 3600_000, load, force, true);
  onRenewed(() => { told++; });
  assert.equal(await get(), 'old'); // nothing kept yet: waited for
  assert.equal(await get(), 'old');
  assert.deepEqual([asked, told], [1, 0]);
  await p.pass(2 * 3600_000);
  now = 'new';
  assert.equal(await get(), 'old');
  await p.pass(1000);
  assert.deepEqual([await get(), asked, told], ['new', 2, 1]);
  await p.pass(2 * 3600_000);
  now = 'down';
  assert.equal(await get(), 'new');
  await p.pass(1000);
  assert.deepEqual([await get(), told], ['new', 1]);
  now = 'pulled down for';
  assert.equal(await get(true), 'pulled down for'); // asked for by hand: waited for
});
