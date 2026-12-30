/** The small shared parts: finding a name, the day it is, and the relay's line. */
import assert from 'node:assert/strict';
import { phone, settle, test } from './phone';
import { localDay } from '../day';
import { bare, matcher, matches } from '../find';

test('a name is found the way a person types it', () => {
  for (const [name, q] of [
    ['Dúnedain Rangers', 'dunedain'], ['Urza’s Saga', 'urzas saga'], ['Urza’s Saga', "urza's"], ['Lim-Dûl’s Vault', 'lim dul'], ['Fire // Ice', 'fire ice'], ['Incline dumbbell press', 'press incline'],
    ['Treadmill run', 'run'], ['Dune: Part 2', '2'],
    ['R.M.S. Titanic', 'rms titanic'], ['R.M.S. Titanic', 'r.m.s.'], ['R.M.S. Titanic', 'r m s titanic'], ['RMS Titanic', 'r.m.s. titanic'], ['Mr. Foxglove', 'mr foxglove'],
  ]) assert.equal(matches(name, q), true, `${q} in ${name}`);
  for (const [name, q] of [['Crunches', 'run'], ['Squat', 'squat rack'], ['Squat', ''], ['Squat', ' - '], ['R.M.S. Titanic', 'srm'], ['B.F.M.', 'rms']]) assert.equal(matches(name, q), false, `${q} in ${name}`);
  assert.deepEqual(['Hip thrust', 'Leg press', 'Calf press'].filter(matcher('press')), ['Leg press', 'Calf press']);
  assert.equal(bare('Ifh-Bíff “Efreet”'), 'ifh-biff "efreet"');
});

test('the day is the one on the wall, late in the evening too', () => {
  phone('2027-01-20T23:30');
  assert.equal(new Date().toISOString().slice(0, 10), '2027-01-21');
  assert.equal(localDay(), '2027-01-20');
  assert.equal(localDay(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
});

test('the relay: a few at once, then one every few seconds; what someone waits for goes first; twice asked is asked once', async () => {
  const p = phone();
  const { relayText } = await p.load('/shared/relay.ts');
  const got: string[] = [];
  p.web = (url) => { got.push(url.slice(-2)); return { data: { text: url } }; };
  const all = Array.from({ length: 12 }, (_, i) => relayText(`https://x/${String(i).padStart(2, '0')}`));
  assert.equal(relayText('https://x/11'), all[11]);
  void relayText('https://x/me', 'text', true);
  await settle();
  assert.deepEqual(got, ['00', '01', '02', 'me', '03']); // three were already on their way
  await p.pass(4500);
  assert.equal(got.length, 6);
  await p.pass(60_000);
  assert.equal(got.length, 13);
  assert.ok(got.length <= 20); // its free limit in a minute
  assert.equal((await all[11]).endsWith('/11'), true);
});

test('the relay says it is too much: everything waits, and the question is asked again', async () => {
  const p = phone();
  const { relayText } = await p.load('/shared/relay.ts');
  let n = 0;
  p.web = () => (++n === 1 ? new Response('', { status: 429 }) : { data: { text: 'here' } });
  const one = relayText('https://x/1');
  await p.pass(10_000);
  assert.equal(n, 1);
  await p.pass(20_000);
  assert.equal(await one, 'here');
  p.web = () => new Response('', { status: 500 });
  const bad = relayText('https://x/2');
  const refused = assert.rejects(bad, /500/);
  await p.pass(10_000);
  await refused;
});
