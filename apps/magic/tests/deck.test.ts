/** The finished deck, and what a backup brings back. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { phone, test, type Phone } from '../../../shared/tests/phone';
import { card, magic, scryfall, waiting } from './scryfall';

const POOL = [card('lead', 'Lathril, Blade of the Elves', 'Legendary Creature — Elf Noble'), card('a', 'Llanowar Elves'), card('b', 'Fire // Ice', 'Instant // Instant'), card('c', 'Command Tower', 'Land'), card('d', 'Séance', 'Enchantment')];
const pick = (number: string) => ({ scryfallId: 'x', set: 'dom', setName: 'Dominaria', number, image: null, labels: [], finishes: ['nonfoil'], foil: false });

async function deck(p: Phone) {
  const s = scryfall(p, POOL.slice(1));
  const m = await magic(p);
  const db = await (await p.load('/shared/store.ts')).getDb();
  const { toCard } = await p.load('/apps/magic/scryfall.ts');
  await db.put('cards', toCard(POOL[0]));
  const { id } = await m.start({ name: 'Elves: the deck?', commanderId: 'lead' });
  for (const [c, d] of [['a', 'keep'], ['b', 'keep'], ['c', 'keep'], ['d', 'cut']] as const) await m.api.swipe(id, c, d);
  await m.api.setPrinting(id, 'a', pick('168'));
  await m.api.setNote(id, 'b', 'Both halves');
  await m.api.setBasics(id, null);
  return { ...m, id, s };
}

test('the list for ManaBox: the commander, then by type, names untouched, the printing you chose, the basic lands with the lands', async () => {
  const p = phone();
  const { api, id } = await deck(p);
  assert.deepEqual(await api.exportDeck(id), {
    text: '// COMMANDER\n1 Lathril, Blade of the Elves\n\n// CREATURES\n1 Llanowar Elves (DOM) 168\n\n// INSTANTS\n1 Fire // Ice\n\n// LANDS\n1 Command Tower\n96 Forest',
    count: 100, fileName: 'Elves the deck.txt',
  });
  await api.undo(id); // one card is to be decided again: the list holds what is kept so far, and no lands yet
  assert.deepEqual([(await api.exportDeck(id)).count, /Forest/.test((await api.exportDeck(id)).text)], [4, false]);
});

test('the finished deck is a hundred cards: its lands share the places left, yours stay as you set them until another round', async () => {
  const p = phone();
  const cost = (id: string, mana_cost: string) => card(id, `Card ${id}`, 'Creature — Elf', { mana_cost });
  scryfall(p, [cost('a', '{2}{G}{G}'), cost('b', '{W}'), cost('c', '{G/W}'), cost('d', '{5}')]);
  const m = await magic(p);
  const { toCard } = await p.load('/apps/magic/scryfall.ts');
  await (await (await p.load('/shared/store.ts')).getDb()).put('cards', toCard(card('lead', 'Trostani', 'Legendary Creature — Dryad', { color_identity: ['W', 'G'], mana_cost: '{G}{G}{W}{W}' })));
  const { id } = await m.start({ commanderId: 'lead' });
  assert.equal((await m.api.deck(id)).complete, false);
  for (const c of ['a', 'b', 'c']) await m.api.swipe(id, c, 'keep');
  await m.api.swipe(id, 'd', 'cut');
  // Green is asked for four and a half times, white three and a half times, for 96 places.
  let d = await m.api.deck(id);
  assert.deepEqual([d.lands, d.colors, d.total, d.own], [{ Plains: 42, Forest: 54 }, ['W', 'G'], 100, false]);
  await m.api.setBasics(id, { Plains: 40, Forest: 54, 'Snow-Covered Forest': 3 });
  d = await m.api.deck(id);
  assert.deepEqual([d.lands, d.total, d.own], [{ Plains: 40, Forest: 54 }, 98, true]);
  await m.api.swipe(id, 'd', 'keep'); // another card, your lands are not touched
  assert.deepEqual([(await m.api.deck(id)).lands, (await m.api.deck(id)).total], [{ Plains: 40, Forest: 54 }, 99]);
  await m.api.setBasics(id, null);
  assert.deepEqual((await m.api.deck(id)).total, 100);
  await m.api.setBasics(id, { Plains: 1, Forest: 1 });
  await m.api.nextRound(id);
  d = await m.api.deck(id); // the round begun has the same cards: they still make a deck, its lands shared afresh
  assert.deepEqual([d.complete, d.kept, d.total, d.own], [true, 4, 100, false]);
  const { shareLands } = await p.load('/apps/magic/store.ts');
  assert.deepEqual([shareLands(['C'], ['{5}'], 40), shareLands(['U', 'B', 'R'], [null, '{3}'], 10), shareLands(['G'], [], 0)], [{ Wastes: 40 }, { Island: 4, Swamp: 3, Mountain: 3 }, { Forest: 0 }]);
});

test('basic lands planned while sorting take their places from the cards to keep, and give them back', async () => {
  const p = phone();
  scryfall(p, Array.from({ length: 6 }, (_, i) => card(`c${i}`, `Card ${i}`)));
  const m = await magic(p);
  const { id } = await m.start(); // no commander here: a hundred places
  assert.deepEqual([(await m.api.project(id)).lands, (await m.api.project(id)).room], [0, 100]);
  for (const i of [0, 1, 2, 3]) await m.api.swipe(id, `c${i}`, 'keep');
  await m.api.setLands(id, 97); // while cards are left to decide: three to keep
  await m.api.swipe(id, 'c4', 'cut');
  await m.api.swipe(id, 'c5', 'cut');
  let x = await m.api.project(id);
  assert.deepEqual([x.lands, x.state!.keep, x.state!.complete], [97, 4, false]); // one more than there is room for
  assert.equal((await m.api.exportDeck(id)).count, 4);
  x = await m.api.setLands(id, 96); // a land traded for the card
  assert.deepEqual([x.state!.complete, (await m.api.deck(id)).total], [true, 100]);
  // One land taken out of the finished deck makes room for one card more.
  const { lands } = await m.api.deck(id), [name] = Object.keys(lands);
  await m.api.setBasics(id, { [name]: 95 });
  assert.equal((await m.api.project(id)).lands, 95);
  await m.api.swipe(id, 'c4', 'keep');
  assert.deepEqual([(await m.api.deck(id)).complete, (await m.api.deck(id)).total], [true, 100]);
  // Fewer kept than planned: lands fill the deck, and the plan stays for the next round.
  await m.api.setLands(id, 40);
  assert.deepEqual([(await m.api.deck(id)).total, (await m.api.deck(id)).kept], [100, 5]);
  await m.api.nextRound(id);
  assert.equal((await m.api.project(id)).lands, 40);
  // Never fewer than none, never more than a deck has places; and nothing decided is touched by it.
  assert.deepEqual([(await m.api.setLands(id, -3)).lands, (await m.api.setLands(id, 500)).lands], [0, 100]);
  assert.equal((await m.api.piles(id, 1)).keep.total, 5);
});

test('what is read has every change asked for just before it: a land changed, then the list copied; a card decided, then the page left', async () => {
  const p = phone();
  const { api, id } = await deck(p);
  for (const n of [90, 91, 92]) void api.setBasics(id, { Forest: n });
  assert.match((await api.exportDeck(id)).text, /\n92 Forest$/);
  void api.setBasics(id, { Forest: 93 });
  assert.equal((await api.deck(id)).lands.Forest, 93);
  void api.swipe(id, 'd', 'keep');
  const [x, [r], all] = await Promise.all([api.project(id), api.rounds(id), api.piles(id, 1)]);
  assert.deepEqual([x.state!.keep, r.keep, all.keep.total, all.cut.total], [4, 4, 4, 0]);
});

test('the lists of a round: the last decision in front, every card once, an earlier round as it was', async () => {
  const p = phone();
  scryfall(p, Array.from({ length: 9 }, (_, i) => card(`c${i}`, `Card ${i}`)));
  const m = await magic(p);
  const { id } = await m.start();
  for (const i of [3, 1, 4, 0]) await m.api.swipe(id, `c${i}`, 'keep');
  for (const i of [5, 2, 6]) await m.api.swipe(id, `c${i}`, 'cut');
  await m.api.swipe(id, 'c7', 'maybe');
  const ids = (x: any) => x.cards.map((c: any) => c.id).join();
  let all = await m.api.piles(id, 1);
  assert.deepEqual([ids(all.keep), ids(all.cut), ids(all.maybe), ids(all.undecided)], ['c0,c4,c1,c3', 'c6,c2,c5', 'c7', 'c8']);
  await m.api.swipe(id, 'c5', 'keep'); // brought back: the last decision now
  all = await m.api.piles(id, 1, 0, 2);
  assert.deepEqual([ids(all.keep), all.keep.total, ids(all.cut)], ['c5,c0', 5, 'c6,c2']);
  assert.equal(ids((await m.api.piles(id, 1, 2, 9, 'keep')).keep), 'c4,c1,c3');
  await m.api.swipe(id, 'c7', 'cut');
  await m.api.swipe(id, 'c8', 'cut');
  await m.api.nextRound(id);
  await m.api.swipe(id, 'c0', 'cut');
  all = await m.api.piles(id, 1);
  assert.deepEqual([ids(all.keep), ids(all.cut)], ['c5,c0,c4,c1,c3', 'c8,c7,c6,c2']);
  assert.deepEqual([ids((await m.api.piles(id, 2)).cut), (await m.api.piles(id, 2)).undecided.total], ['c0', 4]);
});

test('a backup on a new phone without a connection: every decision is there, the cards by name; they come once it is online', async () => {
  const p = phone();
  const { api, id } = await deck(p);
  await p.quiet();
  await api.setBasics(id, { Forest: 90 });
  await p.quiet();
  const kept = JSON.stringify(await (await p.load('/shared/store.ts')).buildSnapshot('this-phone')); // as it goes to GitHub: no card texts, no pictures
  const before = { list: await api.exportDeck(id), x: (await api.project(id)).state, notes: await api.notes(id) };

  const q = phone('2027-02-01T09:00');
  const s = scryfall(q, POOL);
  s.down = true;
  let m = await magic(q);
  const restored = (await q.load('/shared/store.ts')).restoreSnapshot(JSON.parse(kept));
  await q.pass(3000);
  assert.match((await restored).note, /5 cards still to come/);
  const [x] = await m.api.projects();
  assert.deepEqual((await m.api.roundCards(x.id, 1, 'keep')).cards.map((c) => [c.name, c.images.normal]), [['Llanowar Elves', null], ['Fire // Ice', null], ['Command Tower', null]]);
  assert.deepEqual([x.state!.keep, x.state!.cut, await m.api.notes(x.id)], [before.x!.keep, before.x!.cut, before.notes]);
  assert.deepEqual([(await m.api.deck(x.id)).lands, (await m.api.deck(x.id)).colors], [{ Forest: 90 }, ['G']]); // the lands you set

  s.down = false;
  q.reopen(); // it goes on by itself the next time the app opens
  m = await magic(q);
  const { fillCards } = await q.load('/apps/magic/store.ts');
  const fill = fillCards();
  await q.pass(3000);
  assert.equal(await fill, 0);
  assert.deepEqual(await m.api.exportDeck(x.id), before.list);
  assert.ok((await m.api.roundCards(x.id, 1, 'keep')).cards.every((c) => c.images.normal && c.typeLine));
  assert.deepEqual(await waiting(m.api, x.id), []);
});

test('a deck whose cards are not back on the phone yet has no lands: nobody knows its colors', async () => {
  const p = phone();
  await deck(p);
  await p.quiet();
  const kept = JSON.stringify(await (await p.load('/shared/store.ts')).buildSnapshot('this-phone'));
  const q = phone('2027-02-01T09:00');
  scryfall(q, POOL).down = true;
  const m = await magic(q);
  const restored = (await q.load('/shared/store.ts')).restoreSnapshot(JSON.parse(kept));
  await q.pass(3000);
  await restored;
  const d = await m.api.deck((await m.api.projects())[0].id);
  assert.deepEqual([d.colors, d.lands, d.total], [[], {}, 4]);
});

test('nothing on a page can sway a decision: prices stand on the printings of a card you ask about, and nowhere else; no popularity anywhere', () => {
  const root = `${process.cwd()}/apps/magic/`;
  const pages = ['pages', 'components'].flatMap((d) => fs.readdirSync(root + d).map((f) => `${d}/${f}`));
  assert.ok(pages.length > 10);
  const uses = (re: RegExp) => pages.filter((f) => re.test(fs.readFileSync(root + f, 'utf8').replace(/>[^<>{}]*</g, '><'))).sort(); // what is used, not what is said
  // The sheet of a card (its printings), the printings of the finished deck, the collection; the builder's filter only says which cards to look for.
  assert.deepEqual(uses(/\bprices\b|deckPrices|pricesOf|\bmoney\(|\busd\b|\.eur\b/), ['components/CardModal.tsx', 'components/DeckCards.tsx', 'components/Found.tsx', 'components/OwnedSheet.tsx', 'components/Prints.tsx', 'components/SearchBuilder.tsx', 'pages/Collection.tsx', 'pages/DeckPage.tsx', 'pages/OwnedCards.tsx', 'pages/PrintingsPage.tsx', 'pages/Revealed.tsx', 'pages/Search.tsx']);
  // What is worth something is yours already: in the collection a project shows only once every card of it is decided.
  assert.deepEqual(uses(/usePrices/), ['components/DeckCards.tsx', 'components/OwnedSheet.tsx', 'pages/Collection.tsx', 'pages/DeckPage.tsx', 'pages/OwnedCards.tsx']);
  // Shown with a deck of the collection, and with a project only once it is one (order.test.ts).
  assert.deepEqual(uses(/<DeckCards\b/), ['components/Rounds.tsx', 'pages/DeckAdd.tsx', 'pages/DeckPage.tsx']);
  assert.deepEqual(uses(/<Prints\b/), ['components/CardModal.tsx']);
  // Under the card the sheet opens on stands no price: only a printing taken from the ledge brings its own.
  assert.equal((fs.readFileSync(`${root}components/CardModal.tsx`, 'utf8').match(/pricesOf\(/g) ?? []).length, 1);
  assert.match(fs.readFileSync(`${root}components/CardModal.tsx`, 'utf8'), /\{held && !onHold && <p className="held-line".*pricesOf\(held\)/);
  // Looking up any card at all is a place of its own (and the sets and sales in the news): nothing of a project uses what it shows or how it sorts.
  assert.deepEqual(uses(/\/(Found|LookSheet)'/), ['components/Found.tsx', 'pages/Revealed.tsx', 'pages/Search.tsx']);
  // What others play is only where one asks for it: the Blueprint, the Apprentice and what the two are made of. Never near a card to swipe.
  assert.deepEqual(uses(/from '\.\.\/(edhrec|ideas)'/), ['components/Offers.tsx', 'pages/Apprentice.tsx', 'pages/Blueprint.tsx']);
  assert.deepEqual(uses(/edhrecRank|<Offers\b|\binDecks\b|\bsynergy\b/), ['components/Offers.tsx', 'pages/Apprentice.tsx', 'pages/Blueprint.tsx']);
  assert.deepEqual(uses(/components\/Offers'|\.\/Offers'/), ['pages/Apprentice.tsx', 'pages/Blueprint.tsx', 'pages/DeckPage.tsx', 'pages/Home.tsx', 'pages/NewProject.tsx']); // the last three: only the tools' names
});
