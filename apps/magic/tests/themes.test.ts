/** What a deck is about: written in one's own words, offered from the commander's, and never lost. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { phone, test } from '../../../shared/tests/phone';
import { MOST, offer, tidy, toldBy, withTags } from '../themes';
import { card, magic, scryfall } from './scryfall';

const LUMRA = { name: 'Lumra, Bellow of the Woods', typeLine: 'Legendary Creature — Elemental Bear', oracleText: 'Vigilance, reach\nLumra, Bellow of the Woods’s power and toughness are each equal to the number of lands you control.\nWhen Lumra enters, mill four cards. Then return all land cards from your graveyard to the battlefield tapped.' };

test('themes as they are typed: several between commas, none twice, no more than fit', () => {
  assert.deepEqual(withTags([], 'landfall, land recursion ,creature  tokens,,'), ['Landfall', 'Land recursion', 'Creature tokens']);
  assert.deepEqual(withTags(['Landfall'], 'LANDFALL; my own thing'), ['Landfall', 'My own thing']);
  assert.equal(withTags([], 'a,b,c,d,e,f,g,h,i,j').length, MOST);
  assert.deepEqual([tidy('   '), tidy('élan 😀'), [...tidy('x'.repeat(90))].length], ['', 'Élan 😀', 28]);
});

test('what a commander tells, and what is offered', () => {
  const told = toldBy([LUMRA]);
  for (const t of ['Landfall', 'Lands matter', 'Land recursion', 'Self-mill']) assert.ok(told.includes(t), t);
  for (const t of ['Toughness matters', 'Bears', 'Mill', 'Creature tokens']) assert.ok(!told.includes(t), t);
  assert.ok(toldBy([{ name: 'Krenko, Mob Boss', typeLine: 'Legendary Creature — Goblin Warrior', oracleText: '{T}: Create X 1/1 red Goblin creature tokens, where X is the number of Goblins you control.' }]).slice(0, 2).join() === 'Goblins,Creature tokens');
  assert.equal(offer('land', ['Landfall'], told, [])[0], 'Lands matter');
  assert.deepEqual(offer('tok', [], [], ['My tokens']).slice(0, 2), ['My tokens', 'Land tokens']);
  assert.ok(!offer('', ['Land recursion'], told, ['Landfall']).includes('Land recursion'));
  // They stand beside a deck still being sorted: nothing of what others play may be asked for them.
  for (const f of ['themes.ts', 'components/Themes.tsx']) assert.doesNotMatch(fs.readFileSync(`${process.cwd()}/apps/magic/${f}`, 'utf8'), /from '[^']*(edhrec|ideas|scryfall)'|edhrecRank/);
});

test('themes stay with a project and with a deck, also through a backup, and change nothing else', async () => {
  const pool = [card('a', 'Llanowar Elves', 'Creature — Elf Druid'), card('b', 'Elvish Mystic', 'Creature — Elf Druid')];
  const p = phone();
  scryfall(p, pool);
  const m = await magic(p), was = await m.start(), own = (await p.load('/apps/magic/decks.ts')) as typeof import('../decks');
  const id = await own.decks.create({ name: 'Elves', leaders: [], cards: [] });
  await Promise.all([m.api.setTags(was.id, ['Elves']), m.api.swipe(was.id, 'a', 'keep'), m.api.setTags(was.id, ['Elves', 'Go wide']), own.decks.setTags(id, ['Ramp'])]);
  const now = await m.api.project(was.id);
  assert.deepEqual([now.tags, now.state!.keep, now.name], [['Elves', 'Go wide'], 1, was.name]);
  const kept = JSON.stringify(await (await p.load('/shared/store.ts')).buildSnapshot('x'));
  const q = phone();
  scryfall(q, pool);
  const n = await magic(q), there = (await q.load('/apps/magic/decks.ts')) as typeof import('../decks');
  await (await q.load('/shared/store.ts')).restoreSnapshot(JSON.parse(kept));
  assert.deepEqual([(await n.api.projects())[0].tags, (await there.decks.open(id)).deck.tags], [['Elves', 'Go wide'], ['Ramp']]);
});
