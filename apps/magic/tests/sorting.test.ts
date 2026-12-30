/** Sorting cards into a deck: no card goes missing, every decision counts once, and everything can be undone. */
import assert from 'node:assert/strict';
import { phone, test } from '../../../shared/tests/phone';
import { card, magic, scryfall, waiting } from './scryfall';

const elves = (n: number) => Array.from({ length: n }, (_, i) => card(`c${i}`, `Card ${String(i).padStart(3, '0')}`));

test('a project holds every card the search found, once, by the name it was given, and nothing that is not a card', async () => {
  const p = phone();
  const names = ['Dúnedain Rangers', 'Lim-Dûl’s Vault', 'Fire // Ice', '_____ Goblin', 'R&D’s Secret Lair', 'Ifh-Bíff Efreet', 'Séance'];
  const s = scryfall(p, [
    ...names.map((n, i) => card(`n${i}`, n)), card('n0', 'Dúnedain Rangers', 'Creature', { id: 'another-printing' }),
    card('t', 'Elf', 'Token Creature — Elf', { layout: 'token' }), card('e', 'Garruk Emblem', 'Emblem — Garruk', { layout: 'emblem' }), card('a', 'Art card', 'Card', { layout: 'art_series' }),
  ]);
  s.page = 4;
  const { api, start } = await magic(p);
  const x = await start();
  assert.deepEqual((await waiting(api, x.id)).sort(), [...names].sort());
  assert.equal(x.state!.total, names.length);
});

test('a download that fails says so, and trying again fills the project', async () => {
  const p = phone();
  const s = scryfall(p, elves(5));
  s.down = true;
  const { api, start } = await magic(p);
  const x = await start();
  assert.equal(x.status, 'error');
  assert.match(x.load.error!, /Could not reach Scryfall/);
  s.down = false;
  await api.retry(x.id);
  await p.pass(2000);
  assert.equal((await api.project(x.id)).state!.total, 5);
});

test('an answer that breaks off halfway never leaves a project with cards missing', async () => {
  const p = phone();
  const s = scryfall(p, elves(11));
  s.page = 4;
  const { web } = p;
  let n = 0;
  p.web = (url, init) => { if (++n === 3) s.torn = 1; return web(url, init); }; // the last page, once
  const { api, start } = await magic(p);
  const x = await start();
  assert.equal(x.state!.total, 11);
  // And one that never gets through says so, instead of ending with what was there.
  n = -99;
  s.torn = 0;
  p.web = (url, init) => { if (url.includes('page=3')) s.torn = 1; return web(url, init); };
  const y = await start({ name: 'Again' });
  assert.equal(y.status, 'error');
  assert.match(y.load.error!, /Could not reach Scryfall/);
  assert.equal((await api.project(x.id)).state!.total, 11);
});

test('decisions taken back are not taken for lost storage', async () => {
  const p = phone();
  scryfall(p, elves(8));
  const { api, start } = await magic(p);
  const { id } = await start();
  for (const c of elves(8)) await api.swipe(id, c.oracle_id, 'keep');
  localStorage.setItem('stm.lastSize', '9'); // what the last backup held: the project and its eight decisions
  await api.undo(id);
  assert.equal(localStorage.getItem('stm.lastSize'), null);
  localStorage.setItem('stm.lastSize', '8');
  await api.takeBack(id, 'c0');
  assert.equal(localStorage.getItem('stm.lastSize'), null);
});

test('keep, cut, maybe: each counts once, two at the same moment both count, and undo goes back to the start', async () => {
  const p = phone('2027-01-20T21:30'); // evening here, tomorrow in Greenwich
  scryfall(p, elves(6));
  const { api, start } = await magic(p);
  const { id } = await start();
  await Promise.all([api.swipe(id, 'c0', 'keep'), api.swipe(id, 'c1', 'cut'), api.swipe(id, 'c2', 'maybe')]);
  await api.swipe(id, 'c0', 'keep'); // the same decision again is no decision
  await api.swipe(id, 'c1', 'keep'); // changed: still one card
  const now = async () => { const s = (await api.project(id)).state!; return [s.keep, s.cut, s.maybe, s.remaining, s.today.n]; };
  assert.deepEqual(await now(), [2, 0, 1, 3, 3]);
  assert.deepEqual(await waiting(api, id, 'maybe'), ['Card 002']);
  assert.equal((await api.undo(id)).undone!.card!.name, 'Card 001');
  assert.deepEqual(await now(), [1, 1, 1, 3, 3]);
  await api.takeBack(id, 'c0'); // one card back, the others stay
  assert.deepEqual(await now(), [0, 1, 1, 4, 2]);
  while ((await api.undo(id)).undone);
  assert.deepEqual(await now(), [0, 0, 0, 6, 0]);
  assert.equal((await waiting(api, id)).length, 6);
});

test('everything is still there when the app is opened again, and after the phone let go of the database', async () => {
  const p = phone();
  scryfall(p, elves(6));
  let m = await magic(p);
  const { id } = await m.start();
  await m.api.swipe(id, 'c0', 'keep');
  p.reopen();
  m = await magic(p);
  assert.deepEqual((await waiting(m.api, id)), ['Card 001', 'Card 002', 'Card 003', 'Card 004', 'Card 005']);
  const { getDb } = await p.load('/shared/store.ts');
  (await getDb()).close();
  await m.api.swipe(id, 'c1', 'cut');
  const s = (await m.api.project(id)).state!;
  assert.deepEqual([s.keep, s.cut, s.today.n], [1, 1, 2]);
});

test('the next round is what was kept, once nothing is left open; the rounds before stay', async () => {
  const p = phone();
  scryfall(p, elves(4));
  const { api, start } = await magic(p);
  const { id } = await start();
  await assert.rejects(api.nextRound(id), /still cards to review/);
  for (const [c, d] of [['c0', 'keep'], ['c1', 'cut'], ['c2', 'maybe'], ['c3', 'keep']] as const) await api.swipe(id, c, d);
  await assert.rejects(api.nextRound(id), /Maybe/);
  await api.swipe(id, 'c2', 'cut');
  const next = await api.nextRound(id);
  assert.deepEqual([next.state!.round, next.state!.total, next.state!.remaining], [2, 2, 2]);
  assert.deepEqual(await waiting(api, id), ['Card 000', 'Card 003']);
  assert.equal((await api.undo(id)).undone, null); // a closed round is closed
  const [first] = await api.rounds(id);
  assert.deepEqual([first.keep, first.cut, first.status], [2, 2, 'closed']);
  assert.deepEqual((await api.roundCards(id, 1, 'cut')).cards.map((c) => c.name), ['Card 001', 'Card 002']);
  // Found by name, with the round it was left behind in.
  assert.deepEqual((await api.findCards(id, 'card 001')).found.map((f) => [f.card.name, f.d, f.round, f.here]), [['Card 001', 'cut', 1, false]]);
});

test('the shuffle: a hundred cards not decided yet, the same ones until they are done', async () => {
  const p = phone();
  scryfall(p, elves(130));
  let m = await magic(p);
  const { id } = await m.start();
  for (const c of ['c0', 'c1', 'c2']) await m.api.swipe(id, c, 'cut');
  assert.deepEqual((await m.api.startShuffle(id)).state!.session, { done: 0, size: 100 });
  const dealt = await waiting(m.api, id, 'session');
  assert.equal(new Set(dealt).size, 100);
  assert.ok(!dealt.some((n) => ['Card 000', 'Card 001', 'Card 002'].includes(n)));
  const [first] = (await m.api.queue(id, 'session', 1)).cards;
  await m.api.swipe(id, first.id, 'keep');
  p.reopen();
  m = await magic(p);
  assert.deepEqual(await waiting(m.api, id, 'session'), dealt.slice(1));
  assert.deepEqual((await m.api.project(id)).state!.session, { done: 1, size: 100 });
});

test('the daily goal: a hundred new decisions on one day here, and days count from January 4, 2027', async () => {
  const p = phone('2027-01-03T12:00');
  scryfall(p, elves(210));
  const { api, start } = await magic(p);
  const { id } = await start();
  const swipe = async (from: number, n: number) => { for (let i = from; i < from + n; i++) await api.swipe(id, `c${i}`, 'cut'); };
  await swipe(0, 100);
  let x = await api.project(id);
  assert.deepEqual([x.dailyGoal, x.state!.today.done, x.state!.week.some((d) => d.done)], [true, true, false]);
  p.at('2027-01-04T22:00');
  assert.equal((await api.project(id)).state!.today.n, 0);
  await swipe(100, 100);
  x = await api.project(id);
  assert.deepEqual(x.state!.week.map((d) => d.done), [true, false, false, false, false, false, false]);
  assert.deepEqual(x.state!.days.slice(-2), [{ date: '2027-01-03', n: 100 }, { date: '2027-01-04', n: 100 }]);
  // The streak counts from that day on, goes on over the next, and outlives the project it began on.
  const { id: other } = await start({ name: 'Next' });
  assert.deepEqual([(await api.streak()).n, (await api.streak()).today], [1, true]);
  await api.deleteProject(id);
  p.at('2027-01-05T09:00');
  assert.deepEqual([(await api.streak()).n, (await api.streak()).best, (await api.streak()).today], [1, 1, false]);
  assert.equal((await api.project(other)).state!.week[0].done, true);
});

test('another order moves only what is left, and only the first project has the goal', async () => {
  const p = phone();
  scryfall(p, [card('a', 'Zebra', 'Creature', { cmc: 1 }), card('b', 'Bolt', 'Instant', { cmc: 1 }), card('c', 'Ajani', 'Legendary Planeswalker — Ajani', { cmc: 4 }), card('d', 'Forest hut', 'Land', { cmc: 0 })]);
  const { api, start } = await magic(p);
  const one = await start(), two = await start({ name: 'Second' });
  await api.swipe(one.id, 'b', 'keep');
  await api.reorder(one.id, 'type');
  assert.deepEqual(await waiting(api, one.id), ['Ajani', 'Zebra', 'Forest hut']);
  await api.reorder(one.id, 'cmc');
  assert.deepEqual(await waiting(api, one.id), ['Forest hut', 'Zebra', 'Ajani']);
  assert.equal((await api.project(one.id)).state!.keep, 1);
  assert.deepEqual((await api.projects()).map((x) => [x.name, x.dailyGoal]), [['Elves', true], ['Second', false]]);
  await api.setPriorities([two.id, one.id]);
  assert.deepEqual((await api.projects()).map((x) => [x.name, x.dailyGoal]), [['Second', true], ['Elves', false]]);
  await api.deleteProject(two.id);
  assert.deepEqual((await api.projects()).map((x) => [x.name, x.state!.keep]), [['Elves', 1]]);
});

test('new cards join what is left, marked new; no decision changes and none comes twice', async () => {
  const p = phone();
  const s = scryfall(p, elves(4));
  const { api, start } = await magic(p);
  const { id } = await start();
  await api.swipe(id, 'c0', 'keep');
  s.fresh = [card('n1', 'Brand New'), card('c0', 'Card 000', 'Creature — Elf', { id: 'reprint', scryfall_uri: 'https://scryfall.com/card/new/1' }), card('t', 'Elf', 'Token Creature — Elf', { layout: 'token' })];
  const scan = api.scanNewCards(id);
  await p.pass(3000);
  assert.deepEqual((await scan).names, ['Brand New']);
  const q = (await api.queue(id, 'swipe', 20)).cards;
  assert.deepEqual(q.map((c) => [c.name, !!c.isNew]), [['Brand New', true], ['Card 001', false], ['Card 002', false], ['Card 003', false]]); // in its place, A to Z
  const x = await api.project(id);
  assert.deepEqual([x.state!.keep, x.state!.total, x.state!.newCount], [1, 5, 1]);
  assert.match((await api.cardsById(['c0']))[0].scryfallUri!, /card\/x\/c0/); // the picture you know stays
  const again = api.scanNewCards(id);
  await p.pass(3000);
  assert.equal((await again).added, 0);
});

test('what an older check added and is no card is taken out again, and the check does not wait for itself', async () => {
  const p = phone();
  scryfall(p, elves(3));
  const { id } = await (await magic(p)).start();
  await p.quiet();
  const db = await (await p.load('/shared/store.ts')).getDb();
  const { toCard } = await p.load('/apps/magic/scryfall.ts');
  await db.put('cards', { ...toCard(card('t', 'Elf')), typeLine: 'Token Creature — Elf' });
  await db.put('rc', { pid: id, round: 1, cardId: 't', name: 'Elf', cat: 'Creatures', pos: 9, d: null, newAt: '2027-01-19T09:00:00.000Z' });
  p.reopen();
  const { api } = await magic(p);
  assert.equal((await api.project(id)).state!.total, 4);
  let done = false;
  void api.scanNewCards(id).then(() => { done = true; });
  await p.pass(1000);
  assert.deepEqual([done, (await api.project(id)).state!.total, (await waiting(api, id)).includes('Elf')], [true, 3, false]);
});

test('a card off the ban list joins, marked so', async () => {
  const p = phone('2027-01-20T09:00');
  const s = scryfall(p, elves(2));
  s.banned = [card('u', 'Primeval Titan', 'Creature — Giant')];
  const { api, start } = await magic(p);
  const { id } = await start();
  p.at('2027-01-22T09:00');
  s.cards = [...s.cards, s.banned[0]];
  s.banned = [];
  const { checkAllProjects } = await p.load('/apps/magic/newcards.ts');
  const check = checkAllProjects();
  await p.pass(5000);
  await check;
  assert.deepEqual((await api.queue(id, 'swipe', 20)).cards.map((c) => [c.name, !!c.unbanned]), [['Card 000', false], ['Card 001', false], ['Primeval Titan', true]]);
});

test('days in a row: whichever project had the goal, today still open or not, and a project deleted takes none along', async () => {
  const p = phone();
  const { streakOf } = (await p.load('/apps/magic/streak.ts')) as typeof import('../streak');
  const at = (days: string[], today: string) => { const { n, best, today: t } = streakOf(days, today); return [n, best, t]; };
  assert.deepEqual(at([], '2027-01-05'), [0, 0, false]);
  assert.deepEqual(at(['2027-01-04', '2027-01-05'], '2027-01-05'), [2, 2, true]);
  assert.deepEqual(at(['2027-01-05', '2027-01-04', '2027-01-05'], '2027-01-06'), [2, 2, false]); // today can still be made
  assert.deepEqual(at(['2027-01-04', '2027-01-05'], '2027-01-07'), [0, 2, false]);
  // Over the two nights the clocks change, a month's end and a new year.
  const run = (from: string, n: number) => Array.from({ length: n }, (_, i) => { const d = new Date(`${from}T12:00:00`); d.setDate(d.getDate() + i); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  const year = run('2027-01-04', 400);
  assert.deepEqual(at(year, year[399]), [400, 400, true]);
});
