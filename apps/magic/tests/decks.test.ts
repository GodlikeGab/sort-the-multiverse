/** Your own decks: a list read as it was pasted, its cards found, and nothing of a deck lost. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { phone, test, type Phone } from '../../../shared/tests/phone';
import { card, scryfall } from './scryfall';

const reader = async (p: Phone) => (await p.load('/apps/magic/decklist.ts')).readList as typeof import('../decklist').readList;
const raw = (id: string, name: string, set: string, number: string, type = 'Creature — Elf', x: object = {}) => card(id, name, type, { set, set_name: set.toUpperCase(), collector_number: number, finishes: ['nonfoil', 'foil'], ...x });
const POOL = [
  raw('krenko', 'Krenko, Mob Boss', 'ddt', '52', 'Legendary Creature — Goblin Warrior', { color_identity: ['R'] }), raw('ring', 'Sol Ring', 'c21', '263', 'Artifact', { color_identity: [] }),
  raw('jotun', 'Jötun Grunt', 'csp', '8'), raw('fire', 'Fire // Ice', 'mh2', '290', 'Instant // Instant'), raw('borrower', 'Brazen Borrower // Petty Theft', 'eld', '39', 'Creature — Faerie // Instant — Adventure'),
  raw('mountain', 'Mountain', 'eld', '262', 'Basic Land — Mountain'), raw('etali', 'Etali, Primal Storm', 'rix', '100', 'Legendary Creature — Elder Dinosaur'),
];
async function open(p: Phone) {
  scryfall(p, POOL);
  return { ...(await p.load('/apps/magic/decks.ts')) as typeof import('../decks'), readList: await reader(p) };
}
/** An answer that takes several searches: they keep their distance, so time has to pass. */
async function soon<T>(p: Phone, x: Promise<T>): Promise<T> {
  let done = false;
  const y = x.finally(() => { done = true; });
  y.catch(() => {});
  for (let i = 0; i < 60 && !done; i++) await p.pass(200);
  if (!done) throw new Error('It never came.');
  return y;
}
const names = (l: { n: number; name: string }[]) => l.map((x) => `${x.n} ${x.name}`);

test('a list from anywhere: ManaBox, Moxfield, Archidekt, Arena, or typed', async () => {
  const readList = await reader(phone());
  let l = readList('// COMMANDER\n1 Lathril, Blade of the Elves\n\n// CREATURES\n1 Llanowar Elves (DOM) 168\n\n// LANDS\n96 Forest');
  assert.deepEqual([names(l.leaders), names(l.main)], [['1 Lathril, Blade of the Elves'], ['1 Llanowar Elves', '96 Forest']]);
  assert.deepEqual(l.main[0], { n: 1, name: 'Llanowar Elves', set: 'dom', number: '168' });
  l = readList('1 Atraxa, Praetors’ Voice (2XM) 190 *F*\n1x Sol Ring (c21) 263 [Ramp]\n1x Krenko, Mob Boss (ddt) 52 [Commander{top}]\n1 Fire / Ice (MH2) 290 #burn #!cheap\n1x Duress (abc) 1 [Maybeboard{noDeck}{noPrice}]');
  assert.deepEqual([names(l.leaders), names(l.main), names(l.beside)], [['1 Krenko, Mob Boss'], ['1 Atraxa, Praetors\' Voice', '1 Sol Ring', '1 Fire // Ice'], ['1 Duress']]);
  assert.equal(l.main[0].foil, true);
  l = readList('About\r\nName My Deck\r\n\r\nCommander\r\n1 Krenko, Mob Boss\r\n\r\nDeck\r\n30 Mountain\r\n1 Commander\'s Sphere\r\n\r\nSideboard\r\n1 Duress');
  assert.deepEqual([l.name, names(l.leaders), names(l.main), names(l.beside)], ['My Deck', ['1 Krenko, Mob Boss'], ['30 Mountain', '1 Commander\'s Sphere'], ['1 Duress']]);
  // Names only: every line is a card, also one that begins like a heading.
  assert.deepEqual(names(readList('Sol Ring\nCommander\'s Sphere\nCreature Bond\nBattle Rampart').main), ['1 Sol Ring', '1 Commander\'s Sphere', '1 Creature Bond', '1 Battle Rampart']);
  // A heading of one's own among counted lines may be a card forgotten a figure: it is looked for, and no loss when it is none.
  assert.deepEqual(readList('Board Wipes\n1 Damnation\n1 Wrath of God').main.map((x) => [x.name, !!x.unsure]), [['Board Wipes', true], ['Damnation', false], ['Wrath of God', false]]);
  // The commander apart by an empty line, as one site writes it.
  l = readList(`1 Krenko, Mob Boss\n\n${Array.from({ length: 30 }, (_, i) => `1 Card ${i}`).join('\n')}`);
  assert.deepEqual([names(l.leaders), l.main.length], [['1 Krenko, Mob Boss'], 30]);
});

test('a pasted list becomes a deck: names as Scryfall has them, the printing it names, what was not found said', async () => {
  const p = phone();
  const { findList, readList, decks, listOf, standing } = await open(p);
  const f = await soon(p, findList(readList('1 Krenko, Mob Boss (DDT) 52\n1 sol ring (C21) 263 *F*\n1 Jotun Grunt\n1 Brazen Borrower\n20 Mountain (ELD) 262\n10 Mountain\n1 Sol Rign\nRamp:\n1 Fire // Ice (XXX) 9')));
  assert.deepEqual(f.cards.map((c) => `${c.n} ${c.name} ${c.pick ? c.pick.set + c.pick.number + (c.pick.foil ? ' foil' : '') : '-'}`),
    ['1 Brazen Borrower // Petty Theft -', '1 Jötun Grunt -', '1 Krenko, Mob Boss ddt52', '1 Sol Ring c21263 foil', '1 Fire // Ice -', '30 Mountain eld262']);
  assert.deepEqual([f.lost, f.leaders], [['Sol Rign'], []]);
  const id = await decks.create({ name: 'Goblins: mine?', leaders: ['krenko'], cards: f.cards });
  p.reopen();
  const x = await (await open(p)).decks.open(id);
  assert.deepEqual([x.count, x.colors, standing(x.count)], [35, ['R'], '35 cards, 65 to go']);
  assert.equal(listOf(x.deck).text, '// COMMANDER\n1 Krenko, Mob Boss (DDT) 52\n\n// CREATURES\n1 Brazen Borrower // Petty Theft\n1 Jötun Grunt\n\n// ARTIFACTS\n1 Sol Ring (C21) 263\n\n// INSTANTS\n1 Fire // Ice\n\n// LANDS\n30 Mountain (ELD) 262');
  // The list it writes is one it can read again.
  const again = await soon(p, findList(readList(listOf(x.deck).text)));
  assert.deepEqual([again.leaders, again.lost, again.cards.map((c) => [c.id, c.n])], [['krenko'], [], x.deck.cards.map((c) => [c.id, c.n])]);
});

test('cards added and taken out by quick taps all count; one taken out comes back as it was', async () => {
  const p = phone();
  const { decks, findList, readList } = await open(p);
  const f = await soon(p, findList(readList('Commander\n1 Krenko, Mob Boss\n\nDeck\n1 Sol Ring (C21) 263 *F*\n9 Mountain')));
  const id = await decks.create({ name: 'G', leaders: f.leaders, cards: f.cards });
  await Promise.all([1, 1, 1, -1].map((by) => decks.step(id, 'mountain', by)));
  await Promise.all([decks.add(id, f.of.get('ring')!), decks.rename(id, 'Goblins')]);
  let d = (await decks.open(id)).deck;
  assert.deepEqual([d.name, d.cards.map((c) => [c.id, c.n])], ['Goblins', [['krenko', 1], ['ring', 2], ['mountain', 11]]]);
  const was = d.cards[0];
  await decks.step(id, 'krenko', -1);
  assert.deepEqual((await decks.open(id)).deck.leaders, []);
  await decks.putBack(id, was, true);
  d = (await decks.open(id)).deck;
  assert.deepEqual([d.leaders, d.cards.length], [['krenko'], 3]);
});

test('a deck is in the backup; on a new phone its cards stand there by name and come once it is online', async () => {
  const p = phone();
  const { decks, findList, readList } = await open(p);
  const f = await soon(p, findList(readList('Commander\n1 Krenko, Mob Boss\n\nDeck\n1 Sol Ring (C21) 263\n1 Jötun Grunt')));
  const id = await decks.create({ name: 'Goblins', leaders: f.leaders, cards: f.cards });
  const snap = await (await p.load('/shared/store.ts')).buildSnapshot('x');
  const q = phone();
  const s = scryfall(q, POOL);
  s.down = true;
  const { api } = await q.load('/apps/magic/store.ts');
  const own = (await q.load('/apps/magic/decks.ts')) as typeof import('../decks');
  await (await q.load('/shared/store.ts')).restoreSnapshot(JSON.parse(JSON.stringify(snap)));
  let x = await own.decks.open(id);
  assert.deepEqual([x.count, [...x.of.values()].map((c) => [c.name, !!c.waiting])], [3, [['Jötun Grunt', true], ['Krenko, Mob Boss', true], ['Sol Ring', true]]]);
  assert.equal(own.faceOf(x), null);
  s.down = false;
  const { fillCards } = await q.load('/apps/magic/store.ts');
  assert.equal(await soon(q, fillCards()), 0);
  x = await own.decks.open(id);
  assert.equal([...x.of.values()].some((c) => c.waiting), false);
  assert.ok(api);
});

test('who may lead, and which two together', async () => {
  const { canLead, paired } = await open(phone());
  const { toCard } = await phone().load('/apps/magic/scryfall.ts');
  const c = (name: string, type: string, oracle_text = '', x: object = {}) => toCard(raw(name, name, 'x', '1', type, { oracle_text, ...x }));
  assert.deepEqual([c('a', 'Legendary Creature — Elf'), c('b', 'Creature — Elf'), c('c', 'Legendary Planeswalker — Teferi', 'Teferi can be your commander.'), c('d', 'Legendary Artifact — Vehicle', '', { power: '5', toughness: '5' }), c('e', 'Legendary Artifact')].map(canLead), [true, false, true, true, false]);
  const partner = (n: string) => c(n, 'Legendary Creature — Human', 'Flying\nPartner (You can have two commanders if both have partner.)');
  const doctor = c('The Tenth Doctor', 'Legendary Creature — Time Lord Doctor'), rose = c('Rose Tyler', 'Legendary Creature — Human', 'Doctor\'s companion (You can have two commanders if the other is the Doctor.)');
  const z = c('Zndrsplt, Eye of Wisdom', 'Legendary Creature — Homunculus', 'Partner with Okaun, Eye of Chaos (When…)'), o = c('Okaun, Eye of Chaos', 'Legendary Creature — Cyclops', 'Partner with Zndrsplt, Eye of Wisdom (When…)');
  assert.deepEqual([paired(partner('x'), partner('y')), paired(doctor, rose), paired(z, o), paired(z, partner('x')), paired(partner('x'), c('a', 'Legendary Creature — Elf'))], [true, true, true, false, false]);
});

test('every official deck in the list is a hundred cards with its commander', async () => {
  const { precons, preconList } = await open(phone());
  const all = await precons();
  assert.ok(all.length > 200);
  for (const p of all) {
    const l = preconList(p);
    assert.equal([...l.leaders, ...l.main].reduce((n, c) => n + c.n, 0), 100, p.name);
    assert.equal(l.leaders.length, p.leaders.length, p.name);
    assert.ok([...l.leaders, ...l.main].every((c) => c.set && c.number && !/[+*]/.test(c.number)), p.name);
  }
  assert.ok(fs.existsSync('scripts/precons.mjs'));
});
