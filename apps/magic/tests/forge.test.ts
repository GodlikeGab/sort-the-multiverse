import assert from 'node:assert/strict';
import { phone, test, type Phone } from '../../../shared/tests/phone';
import { card, magic, scryfall } from './scryfall';

const libs = async (p: Phone) => ({ e: (await p.load('/apps/magic/edhrec.ts')) as typeof import('../edhrec'), i: (await p.load('/apps/magic/ideas.ts')) as typeof import('../ideas'), d: ((await p.load('/apps/magic/decks.ts')) as typeof import('../decks')), c: (await p.load('/apps/magic/collection.ts')) as typeof import('../collection') });
const rec = (id: string, name: string, x: object = {}) => ({ id: `print-${id}`, name, num_decks: 50, potential_decks: 100, synergy: 0.5, lift: 4, trend_zscore: 0, ...x });
const pageOf = (cards: object[], x: object = {}) => ({ creature: 20, land: 38, basic: 10, panels: { taglinks: [{ slug: 'elves', value: 'Elves', count: 7 }, { slug: 'lands-matter', value: 'Lands Matter', count: 90 }] }, container: { json_dict: { card: { num_decks: 1234 }, cardlists: [{ tag: 'topcommanders', header: 'Top Commanders', cardviews: [rec('x', 'Somebody')] }, { tag: 'topcards', header: 'Top Cards', cardviews: cards }] } }, ...x });

test('a commander’s page is found by its name: accents, two sides, signs and pairs', async () => {
  const { e } = await libs(phone());
  const names = { 'Minsc & Boo, Timeless Heroes': 'minsc-boo-timeless-heroes', 'Esika, God of the Tree // The Prismatic Bridge': 'esika-god-of-the-tree', 'Lim-Dûl the Necromancer': 'lim-dul-the-necromancer', 'Kongming, "Sleeping Dragon"': 'kongming-sleeping-dragon', 'Ratonhnhaké:ton': 'ratonhnhaketon', 'Sythis, Harvest’s Hand': 'sythis-harvests-hand', "Sythis, Harvest's Hand": 'sythis-harvests-hand' };
  for (const [name, slug] of Object.entries(names)) assert.equal(e.slugOf(name), slug);
  assert.deepEqual([[], ['G'], ['R', 'U'], ['G', 'W', 'U', 'B'], [...'WUBRG']].map(e.colorsOf), ['colorless', 'mono-green', 'izzet', 'witch-maw', 'five-color']);
});

test('EDHREC’s page is read, followed where it points elsewhere, kept, and shown again without a connection', async () => {
  const p = phone(), { e } = await libs(p), asked: string[] = [];
  let down = false;
  p.web = (url) => {
    if (down) throw new TypeError('Failed to fetch');
    asked.push(url.replace('https://json.edhrec.com/pages/', ''));
    if (url.includes('tymna-thrasios')) return { redirect: '/commanders/thrasios-tymna' };
    if (url.includes('thrasios-tymna')) return pageOf([rec('a', 'Séance', { num_decks: 1, potential_decks: 3 }), rec('b', 'Fire // Ice', { synergy: -0.04, trend_zscore: 2 })]);
    return new Response('no', { status: 403 });
  };
  const plan = (await e.planOf(['Tymna', 'Thrasios']))!;
  assert.deepEqual(asked, ['commanders/tymna-thrasios.json', 'commanders/thrasios-tymna.json']);
  assert.deepEqual([plan.decks, plan.themes.map((t) => t.name), plan.drawers.map((d) => d.name), plan.usual.land], [1234, ['Lands Matter', 'Elves'], ['Top Cards'], 38]); // whom others chose is no card
  assert.deepEqual(plan.drawers[0].cards.map((c) => [c.name, ...Object.values(e.said(c))]), [['Séance', '33%', '+50%', '4.0', 'Steady'], ['Fire // Ice', '50%', '−4%', '4.0', 'Rising']]);
  assert.deepEqual(e.inOrder(plan.drawers[0].cards, 'share').map((c) => c.name), ['Fire // Ice', 'Séance']);
  await e.planOf(['Tymna', 'Thrasios']);
  assert.equal(asked.length, 2); // kept
  assert.equal(await e.planOf(['Nobody']), null); // no page is no fault
  down = true;
  await p.pass(3 * 86400_000);
  assert.equal((await e.planOf(['Tymna', 'Thrasios']))!.decks, 1234);
  await assert.rejects(e.planOf(['Somebody Else']));
});

test('an idea is found from a few words, and words that are no theme become a search', async () => {
  const { i } = await libs(phone());
  const themes = [['Dragons', 'dragons'], ["Dragon's Approach", 'dragons-approach'], ['Minions', 'minions'], ['Coin Flip', 'coin-flip'], ['+1/+1 Counters', 'plus-1-plus-1-counters']].map(([name, slug]) => ({ name, slug, n: 5 }));
  const names = (q: string) => i.ideasFor(q, themes).map((x) => x.name);
  assert.equal(names('a mini games deck where as many cards as possible are random')[0], 'Mini-games');
  assert.ok(!names('mini games random').includes('Minions'));
  assert.deepEqual(names('dragon').slice(0, 2).sort(), ['Dragons', "Dragon's Approach"].sort());
  assert.ok(names('coins').includes('Coin Flip'));
  assert.deepEqual([names(''), names('xyzzy')], [[], []]);
  assert.match(i.wordParts('party "hats"')[0][1], /o:"party" o:"hats"/); // a quotation mark cannot break the search
});

test('the Apprentice fills a deck to exactly a hundred: nothing twice, nothing strong or dear, the lands last', async () => {
  const { i } = await libs(phone());
  const offer = (name: string, x: object = {}, own: object = {}) => ({ id: name, name, image: '', card: { name, prices: { usd: 1 }, oracleText: '', ...own } as any, ...x });
  const some = (k: string, n: number) => Array.from({ length: n }, (_, j) => offer(`${k} ${j}`));
  const needs = Object.fromEntries(i.NEEDS.map((n) => [n.key, some(n.key, 60)]));
  needs.mana.unshift(offer('Mana Crypt', { strong: true }), offer('Dear', {}, { prices: { usd: 90 } }), offer('Idea 0'));
  needs.lands.unshift(offer('Command Tower', {}, { oracleText: 'Add one mana of any color' }));
  const idea = [{ key: 'a', name: 'A', offers: some('Idea', 40) }, { key: 'b', name: 'B', offers: [offer('Idea 1'), ...some('Other', 9)] }];
  const have = [{ name: 'Leader', land: false, n: 1 }, { name: 'mana 1', land: false, n: 1 }, { name: 'Forest', land: true, n: 4 }];
  const { take, basics } = i.fillUp(have, needs, idea, 1);
  const names = take.map((o) => o.name);
  assert.equal(6 + take.length + basics, 100);
  assert.equal(new Set([...names, 'Leader', 'mana 1']).size, names.length + 2);
  assert.ok(!['Mana Crypt', 'Dear', 'Command Tower'].some((n) => names.includes(n)));
  assert.ok(names.filter((n) => /^(Idea|Other)/.test(n)).length > 25);
  assert.equal(names.filter((n) => n.startsWith('lands')).length + basics + 4, 37);
  // Nothing to find: only places for lands are left, never a card made up.
  assert.deepEqual(i.fillUp(have, {}, [], 1), { take: [], basics: 94 });
  // A full deck stays as it is.
  assert.deepEqual(i.fillUp([{ name: 'X', land: false, n: 100 }], needs, idea, 3), { take: [], basics: 0 });
});

test('a deck forged by hand stands in the Forge until it is a hundred, then among the decks, never in both', async () => {
  const p = phone();
  const own = [card('l', 'Leader', 'Legendary Creature — Elf', { mana_cost: '{1}{G}{U}{U}', color_identity: ['G', 'U'] }), card('f', 'Forest', 'Basic Land — Forest', { mana_cost: '' }), card('i', 'Island', 'Basic Land — Island', { mana_cost: '', color_identity: ['U'] }), card('s', 'Séance', 'Enchantment', { mana_cost: '{G}' })];
  scryfall(p, own);
  await magic(p);
  const { d, c } = await libs(p), { toCard } = (await p.load('/apps/magic/scryfall.ts')) as typeof import('../scryfall');
  const lead = toCard(own[0]);
  await d.learn([lead]);
  const id = await d.decks.create({ name: 'Mine', forge: 'anvil', leaders: ['l'], cards: [{ id: 'l', name: 'Leader', cat: 'Creatures', n: 1 }] });
  const plain = await d.decks.create({ name: 'Begun in the collection' });
  const where = async () => [(await c.inForge()).map((x) => x.deck.name), (await c.shelves()).decks.map((x) => x.deck.name).sort()];
  assert.deepEqual(await where(), [['Mine'], ['Begun in the collection']]);
  await p.quiet();
  const back = p.quiet().then(() => d.decks.addAll(id, [toCard(own[3]), lead], 98)); // the leader is there already: not twice
  await p.pass(3000);
  const undo = await back;
  const full = await d.decks.open(id);
  assert.deepEqual(full.deck.cards.map((x) => [x.name, x.n]), [['Leader', 1], ['Séance', 1], ['Forest', 49], ['Island', 49]]);
  assert.deepEqual([full.count, await where()], [100, [[], ['Begun in the collection', 'Mine']]]);
  await d.decks.setLands(id, 10);
  assert.deepEqual([(await d.decks.open(id)).count, await where()], [12, [['Mine'], ['Begun in the collection']]]);
  await undo();
  assert.equal((await d.decks.open(id)).count, 1);
  assert.equal((await d.decks.open(plain)).count, 0);
});
