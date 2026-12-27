/** The collection: cards owned, brought in from other apps, and which decks stand where. */
import assert from 'node:assert/strict';
import { phone, test, type Phone } from '../../../shared/tests/phone';
import { card, magic, scryfall } from './scryfall';

const raw = (id: string, name: string, set: string, number: string, x: object = {}) => card(id, name, 'Artifact', { set, set_name: set.toUpperCase(), collector_number: number, finishes: ['nonfoil', 'foil'], prices: { usd: '2.00', usd_foil: '5.00' }, ...x });
const ID = '11111111-2222-3333-4444-555555555555';
const POOL = [raw('ring', 'Sol Ring', 'c21', '263', { finishes: ['nonfoil'] }), raw('krenko', 'Krenko, Mob Boss', 'ddt', '52'), raw('jotun', 'Jötun Grunt', 'csp', '8', { id: ID, prices: {} }), raw('dan', 'Dandân', 'slp', '1')];
async function open(p: Phone) {
  const s = scryfall(p, POOL);
  return { s, ...(await p.load('/apps/magic/decks.ts')) as typeof import('../decks'), ...(await p.load('/apps/magic/owned.ts')) as typeof import('../owned'), ...(await p.load('/apps/magic/decklist.ts')) as typeof import('../decklist') };
}
async function soon<T>(p: Phone, x: Promise<T>): Promise<T> {
  let done = false;
  const y = x.finally(() => { done = true; });
  y.catch(() => {});
  for (let i = 0; i < 60 && !done; i++) await p.pass(200);
  if (!done) throw new Error('It never came.');
  return y;
}

test('the tables other apps export: ManaBox, Moxfield, Dragon Shield, or a plain list', async () => {
  const { readCards } = await open(phone());
  assert.deepEqual(readCards('\uFEFFName,Set code,Set name,Collector number,Foil,Rarity,Quantity,ManaBox ID,Scryfall ID,Purchase price\r\n"Atraxa, Praetors\' Voice",CM2,Commander,10,foil,mythic,2,7,,1.5\r\nJötun Grunt,CSP,Coldsnap,8,normal,uncommon,1,8,' + ID.toUpperCase() + ',0.2\r\n'), [
    { n: 2, name: 'Atraxa, Praetors\' Voice', set: 'cm2', number: '10', foil: true }, { n: 1, name: 'Jötun Grunt', set: 'csp', number: '8', sid: ID },
  ]);
  assert.deepEqual(readCards('"Count","Tradelist Count","Name","Edition","Condition","Language","Foil","Tags","Last Modified","Collector Number"\n"3","0","Say ""Hi""","c21","Near Mint","English","","","2026-01-01","1"\n"0","0","A wish","c21","","","","","",""'), [{ n: 3, name: 'Say "Hi"', set: 'c21', number: '1' }]);
  assert.deepEqual(readCards('"sep=,"\nFolder Name,Quantity,Trade Quantity,Card Name,Set Code,Set Name,Card Number,Condition,Printing\nBox,1,0,Sol Ring,C21,Commander 2021,263,NearMint,Normal\nBox,1,0,Sol Ring,C21,Commander 2021,263,NearMint,Foil'), [{ n: 1, name: 'Sol Ring', set: 'c21', number: '263' }, { n: 1, name: 'Sol Ring', set: 'c21', number: '263', foil: true }]);
  assert.deepEqual(readCards('Quantity;Name;Foil\n1;Sol Ring;non-foil'), [{ n: 1, name: 'Sol Ring' }]);
  // No table: a card on every line, and nothing set apart.
  assert.deepEqual(readCards('4 Sol Ring (C21) 263 *F*\n1 Krenko, Mob Boss\n\nSideboard\n1 Duress').map((l) => [l.n, l.name, !!l.foil]), [[4, 'Sol Ring', true], [1, 'Krenko, Mob Boss', false], [1, 'Duress', false]]);
});

test('cards brought in are counted on top of what is there; what is not found, or only in another printing, is named', async () => {
  const p = phone();
  const { findSingles, readCards, owned } = await open(p);
  const f = await soon(p, findSingles(readCards(`Name,Set code,Collector number,Foil,Quantity,Scryfall ID\nSol Ring,c21,263,foil,2,\nSol Ring,c21,263,normal,1,\nKrenko,ddt,52,foil,1,\n"Krenko, Mob Boss",xxx,9,normal,1,\nwrong name,csp,8,normal,3,${ID}\nNo Such Card,abc,1,normal,1,`)));
  // A printing that never comes in foil is not foil; one named by its id is that one, whatever it is called there.
  assert.deepEqual(f.cards.map((c) => `${c.n} ${c.card.name} ${c.pick.set}${c.pick.foil ? ' foil' : ''}`), ['3 Sol Ring c21', '1 Krenko, Mob Boss ddt', '3 Jötun Grunt csp']);
  assert.deepEqual([f.lost, f.moved], [['Krenko', 'No Such Card'], ['Krenko, Mob Boss']]);
  await owned.addAll(f.cards);
  await owned.addAll(f.cards.slice(0, 1));
  assert.deepEqual((await owned.all()).map((o) => [o.name, o.n]).sort(), [['Jötun Grunt', 3], ['Krenko, Mob Boss', 1], ['Sol Ring', 6]]);
});

test('quick taps on a card all count, plain and foil apart; the last one gone takes it out, and it can come back', async () => {
  const p = phone();
  const { decks, owned, ownedId } = await open(p);
  const one = (await soon(p, decks.singles('krenko'))).find((x) => x.card.id === 'krenko')!, foil = { ...one.pick, foil: true };
  await Promise.all([1, 1, 1, -1].map((by) => owned.step(one.card, one.pick, by)));
  await owned.step(one.card, foil, 1);
  assert.deepEqual((await owned.all()).map((o) => [o.id, o.n]).sort(), [[ownedId(one.pick), 2], [ownedId(foil), 1]].sort());
  await owned.step(one.card, foil, -1);
  await owned.step(one.card, foil, -1); // once more than there is
  assert.deepEqual((await owned.all()).map((o) => o.n), [2]);
  const was = (await owned.of(one.pick))!;
  await owned.step(one.card, one.pick, -2);
  assert.equal((await owned.all()).length, 0);
  await owned.putBack(was);
  assert.equal((await owned.of(one.pick))!.n, 2);
});

test('the cards you own are in the backup, and their texts come back with them', async () => {
  const p = phone();
  const { decks, owned } = await open(p);
  const one = (await soon(p, decks.singles('jot'))).find((x) => x.card.id === 'jotun')!;
  await owned.step(one.card, one.pick, 4);
  const snap = await (await p.load('/shared/store.ts')).buildSnapshot('x');
  const q = phone(), there = await open(q);
  const store = await q.load('/apps/magic/store.ts');
  await soon(q, (await q.load('/shared/store.ts')).restoreSnapshot(JSON.parse(JSON.stringify(snap))));
  await soon(q, store.fillCards());
  assert.deepEqual((await there.owned.all()).map((o) => [o.name, o.n, o.pick.scryfallId]), [['Jötun Grunt', 4, ID]]);
  assert.equal((await store.api.cardsById(['jotun']))[0].typeLine, 'Artifact');
});

test('decks stand where they belong: a finished project among yours without being copied, precons, other ways to play', async () => {
  const p = phone(), { decks, shelfOf, standing } = await open(p), m = await magic(p);
  const { shelves, priced } = (await p.load('/apps/magic/collection.ts')) as typeof import('../collection');
  const { id } = await m.start({ name: 'Rings' });
  await m.api.swipe(id, 'ring', 'keep');
  await m.api.swipe(id, 'krenko', 'keep');
  await m.api.swipe(id, 'jotun', 'cut');
  assert.equal((await shelves()).decks.length, 0); // one card is still open: nothing of it is shown, nor what it is worth
  await m.api.swipe(id, 'dan', 'cut');
  const mine = await decks.create({ name: 'Mine' }), pre = await decks.create({ name: 'Pre', from: { name: 'Pre', set: 'X' } });
  const c = (cid: string, n: number) => ({ id: cid, name: cid, cat: 'Artifacts' as const, n });
  const dan = await decks.create({ name: 'Dan', cards: [c('dan', 80)], shelf: 'other' });
  let s = await shelves();
  assert.deepEqual([s.decks.map((x) => [x.deck.name, x.project]), s.precons.map((x) => x.deck.id), s.other.map((x) => [x.deck.id, x.count, x.size, standing(x.count, x.size)])], [[['Mine', undefined], ['Rings', id]], [pre], [[dan, 80, 80, '80 cards']]]);
  assert.deepEqual(priced(s.decks[1]).map((x) => x.id).sort(), ['krenko', 'ring']); // its basic lands have no printing to ask for
  await decks.stand(mine, 'other');
  s = await shelves();
  assert.deepEqual(s.other.map((x) => x.deck.name).sort(), ['Dan', 'Mine']);
  // Decks from before there were places.
  const old = (x: object) => shelfOf({ id: 'o', name: 'o', createdAt: '', leaders: [], cards: [], ...x });
  assert.deepEqual([old({ from: { name: 'a', set: 'b' } }), old({ cards: [c('dan', 80)] }), old({ cards: [c('dan', 80)], leaders: ['dan'] }), old({ cards: [c('dan', 12)] }), old({ cards: [c('dan', 100)] })], ['precons', 'other', 'decks', 'decks', 'decks']);
});

test('what cards are worth: each in its printing, foil or not; without a price they are counted, not guessed', async () => {
  const { worthOf } = (await phone().load('/apps/magic/prices.ts')) as typeof import('../prices');
  const pick = (scryfallId: string, foil = false) => ({ scryfallId, set: 'x', setName: 'X', number: '1', image: null, labels: [], finishes: [], foil });
  const all = { a: [1, 2, 5, null], b: [1, null, null, 7], c: [1, null, null, null], 'o:d': [1, 0.5, null, null] } as unknown as Parameters<typeof worthOf>[0];
  assert.deepEqual(worthOf(all, [{ id: 'a', n: 2, pick: pick('a') }, { id: 'a', n: 1, pick: pick('a', true) }, { id: 'b', n: 1, pick: pick('b', true) }, { id: 'c', n: 3, pick: pick('c') }, { id: 'd', n: 4 }, { id: 'e', n: 6, pick: pick('e') }]), { usd: 4 + 5 + 7 + 2, none: 3, open: 6 });
});

test('the decks sold for other ways to play each hold what they say', async () => {
  const { sideDecks, preconList } = await open(phone());
  const all = await sideDecks();
  assert.ok(all.length > 600);
  for (const p of all) {
    const l = preconList(p), n = l.main.reduce((a, c) => a + c.n, 0);
    assert.ok(n >= 20 && n <= 140 && l.leaders.length <= 1 && l.main.every((c) => c.set && c.number && !/[+*]/.test(c.number)), `${p.name}: ${n}`);
  }
  assert.equal(preconList(all.find((p) => p.kind === 'Dandân')!).main.reduce((a, c) => a + c.n, 0), 80);
});
