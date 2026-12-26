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
  return { ...m, id, s };
}

test('the list for ManaBox: the commander, then by type, names untouched, the printing you chose', async () => {
  const p = phone();
  const { api, id } = await deck(p);
  assert.deepEqual(await api.exportDeck(id), {
    text: '// COMMANDER\n1 Lathril, Blade of the Elves\n\n// CREATURES\n1 Llanowar Elves (DOM) 168\n\n// INSTANTS\n1 Fire // Ice\n\n// LANDS\n1 Command Tower',
    count: 4, fileName: 'Elves the deck.txt',
  });
});

test('a backup on a new phone without a connection: every decision is there, the cards by name; they come once it is online', async () => {
  const p = phone();
  const { api, id } = await deck(p);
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

test('nothing on a page can sway a decision: no price outside the finished deck’s printings, no popularity anywhere', () => {
  const root = `${process.cwd()}/apps/magic/`;
  const pages = ['pages', 'components'].flatMap((d) => fs.readdirSync(root + d).map((f) => `${d}/${f}`));
  assert.ok(pages.length > 10);
  const uses = (re: RegExp) => pages.filter((f) => re.test(fs.readFileSync(root + f, 'utf8').replace(/>[^<>{}]*</g, '><'))); // what is used, not what is said
  assert.deepEqual(uses(/\bprices\b|deckPrices|\.usd\b|\.eur\b/), ['pages/PrintingsPage.tsx', 'components/SearchBuilder.tsx']); // the builder's filter only says which cards to look for
  assert.deepEqual(uses(/edhrec/i), []);
});
