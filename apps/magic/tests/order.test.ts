/** The cards of a deck in any order: every card once, whichever it is, and prices only where nothing is left to decide. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { phone, test } from '../../../shared/tests/phone';

const c = (id: string, name: string, cat: string, n = 1, setName?: string) => ({ id, name, cat, n, ...(setName && { pick: { setName } }) }) as any;
const DECK = [c('a', 'Zed', 'Creatures', 1, 'Beta'), c('b', 'abe', 'Creatures'), c('l', 'Island', 'Lands', 12), c('s', 'Sol Ring', 'Artifacts', 1, 'Alpha'), c('w', 'Both', 'Instants'), c('x', 'Unknown one', 'Other')];
const OF = new Map(Object.entries({
  a: { cmc: 5, colors: ['R'], rarity: 'mythic' }, b: { cmc: 2, colors: ['U'], rarity: 'common' }, l: { cmc: 0, colors: [], rarity: 'common' },
  s: { cmc: 1, colors: [], rarity: 'uncommon' }, w: { cmc: 2, colors: ['W', 'U'], rarity: 'rare' },
})) as any;
const COST: Record<string, number | null | undefined> = { a: 3, b: 10, l: 0.1, s: 3, w: null, x: undefined };

test('every order holds every card once, either way round, and says how many there are', async () => {
  const { ordered, ORDERS } = (await phone().load('/apps/magic/order.ts')) as typeof import('../order');
  for (const [by] of ORDERS) for (const back of [false, true]) {
    const g = ordered(DECK, OF, by, back, (x) => COST[x.id]);
    assert.deepEqual(g.flatMap((x) => x.cards.map((y) => y.id)).sort(), ['a', 'b', 'l', 's', 'w', 'x'], `${by} ${back}`);
    assert.equal(g.reduce((n, x) => n + x.n, 0), 17, by);
    assert.equal(new Set(g.map((x) => x.name)).size, g.length);
  }
  const names = (by: any, back = false) => ordered(DECK, OF, by, back, (x) => COST[x.id]).map((g) => `${g.name}:${g.cards.map((x) => x.id).join('')}`);
  assert.deepEqual(names('type'), ['Creatures:ba', 'Artifacts:s', 'Instants:w', 'Lands:l', 'Other:x']);
  assert.deepEqual(names('name'), [':bwlsxa']);
  assert.deepEqual(names('mana'), ['0 mana:x', '1 mana:s', '2 mana:bw', '5 mana:a', 'Lands:l']);
  assert.deepEqual(names('color'), ['Blue:b', 'Red:a', 'Several colors:w', 'Colorless:sx', 'Lands:l']);
  assert.deepEqual(names('rarity'), ['Mythic:a', 'Rare:w', 'Uncommon:s', 'Common:bl', 'Unknown:x']);
  assert.deepEqual(names('set'), ['Alpha:s', 'Any printing:bwlx', 'Beta:a']);
  // What has no price stands last both ways.
  assert.deepEqual([names('price'), names('price', true)], [[':bsalwx'], [':lsabwx']]);
  assert.deepEqual(ordered([], OF, 'price', false, () => 1), []);
});

test('the cards of a project have no price as long as one of them is still to decide', () => {
  const src = (f: string) => fs.readFileSync(`${process.cwd()}/apps/magic/${f}`, 'utf8');
  assert.match(src('components/Rounds.tsx'), /<DeckCards x=\{x\} costs=\{isDone\(p\)\}/);
  assert.match(src('components/DeckCards.tsx'), /asked = useMemo\(\(\) => \(costs \? priced\(x\) : undefined\)/);
  assert.match(src('collection.ts'), /isDone = \(p: Project\) => p\.status === 'ready' && !!p\.state\?\.complete && !p\.state\.remaining;/);
});
