/** The lists that are brought up to date once a week with nobody looking (scripts/lists.mjs). */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from '../../../shared/tests/phone';

test('the weekly look at the lists sees what is new, and refuses a list that lost something', async () => {
  // @ts-expect-error a plain script, without types
  const { lost, news } = await import('../../../scripts/compare.mjs');
  const read = (f: string) => JSON.parse(fs.readFileSync(`apps/magic/${f}.json`, 'utf8'));
  const was = { wizards: read('wizards'), precons: read('precons'), side: read('sidedecks') };
  const copy = () => structuredClone(was);
  assert.deepEqual([lost(was, copy()), news(was, copy())], [[], []]);

  // Written on another day, with nothing in it changed: not worth an update of the app.
  const later = copy(); later.wizards.at = '2030-01-01';
  assert.deepEqual(news(was, later), []);

  const more = copy();
  more.wizards.sales.unshift(['a-sale', '2027-01-11', 'A Sale', [['Forge: The Anvil', '3001,3002', 29.99, 39.99]]]);
  more.precons.unshift(['Hammer Time', 'Forge Commander', '2027-02-05', 'Somebody', 'R', 'x:1*|x:2']);
  more.wizards.ahead.push(['2027-11-05', 'A New Set']);
  assert.deepEqual(news(was, more), ['Set: A New Set, 2027-11-05', 'Secret Lair: Forge: The Anvil', 'Deck: Hammer Time (Forge Commander)']);
  assert.deepEqual(lost(was, more), []);
  // Its cards become known later than its name; and a price put right is a change as well.
  const bare = structuredClone(more); bare.wizards.sales[0][3][0][1] = '=Lightning Bolt';
  assert.deepEqual(news(bare, more), ['Secret Lair, now with its cards: Forge: The Anvil']);
  const price = structuredClone(more); price.wizards.sales[0][3][0][2] = 24.99;
  assert.deepEqual(news(more, price), ['Small corrections']);

  // A page that did not load, or a source cut short.
  const none = copy(); none.wizards.ahead = []; none.wizards.sales = none.wizards.sales.slice(20); none.precons = none.precons.slice(9); none.side = [];
  const said = lost(was, none, '2026-12-27');
  assert.equal(said.length, 4); assert.match(said[0], /Secret Lair drops/); assert.match(said[1], /announced/); assert.match(said[2], /9 Commander decks/);
  const nums = copy(); for (const s of nums.wizards.sales.slice(0, 9)) for (const d of s[3]) d[1] = '';
  assert.match(lost(was, nums)[0], /printings/);
});
