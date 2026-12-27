import assert from 'node:assert/strict';
import { phone, test } from '../../../shared/tests/phone';
import type { Builder } from '../query';
import type * as S from '../search';
import type * as Q from '../query';

const open = async () => { const p = phone(); return { p, s: (await p.load('/apps/magic/search.ts')) as typeof S, q: (await p.load('/apps/magic/query.ts')) as typeof Q }; };

test('everything a card can be asked for reaches Scryfall in its own words, is said in plain ones, and can be taken away again', async () => {
  const { s, q } = await open();
  const n = (op: any, a: string, b = '') => ({ op, a, b });
  const each: [Partial<Builder>, string, string[]][] = [
    [{ name: 'jötun grunt' }, 'name:"jötun" name:"grunt"', ['Named “jötun grunt”']],
    [{ oracle: 'draw a card' }, 'o:"draw a card"', ['Says “draw a card”']],
    [{ oracle: 'draw card', loose: true }, 'o:"draw" o:"card"', ['Says “draw card”']],
    [{ flavor: 'Jaya' }, 'ft:"Jaya"', ['Flavor “Jaya”']], [{ lore: 'Ravnica' }, 'lore:"Ravnica"', ['About Ravnica']],
    [{ keywords: 'flying, -haste' }, 'keyword:"flying" -keyword:"haste"', ['Flying', 'Not Haste']],
    [{ cardTypes: ['Artifact', 'Creature', '-Land'] }, '(t:artifact or t:creature) -t:land', ['Artifact or Creature', 'Not Land']],
    [{ cardTypes: ['Artifact', 'Creature'], cardTypeMode: 'all' }, 't:artifact t:creature', ['Artifact', 'Creature']],
    [{ supertypes: ['-Legendary'] }, '-t:legendary', ['Not Legendary']], [{ subtypes: 'elf, -Warrior' }, 't:"elf" -t:"Warrior"', ['Elf', 'Not Warrior']],
    [{ colors: ['W', 'U'], colorMode: 'exact' }, 'c=wu', ['Only white, blue']], [{ colors: ['C'] }, 'c=c', ['Colorless']], [{ identity: ['R'] }, 'id<=r', ['Identity: at most red']],
    [{ mv: n('range', '3', '5') }, 'mv>=3 mv<=5', ['Mana value 3 to 5']], [{ mv: n('range', '7') }, 'mv>=7', ['Mana value at least 7']], [{ mv: n('!=', '2') }, 'mv!=2', ['Mana value not 2']],
    [{ manaCost: '{2}{W}' }, 'm:{2}{W}', ['Cost with {2}{W}']], [{ manaCost: '{2}{W}', costExact: true }, 'm={2}{W}', ['Costs {2}{W}']], [{ produces: ['G'] }, 'produces:g', ['Makes green mana']],
    [{ power: n('>=', '4') }, 'pow>=4', ['Power at least 4']], [{ toughness: n('=', '*') }, 'tou=*', ['Toughness *']], [{ loyalty: n('<', '4') }, 'loy<4', ['Loyalty below 4']],
    [{ rarities: ['rare', 'mythic'] }, '(r:rare or r:mythic)', ['Rare or Mythic']], [{ sets: 'mh3, b:isd, -ltr' }, '(s:mh3 or b:isd) -s:ltr', ['MH3', 'B:ISD', 'Not LTR']],
    [{ year: n('>', '2020') }, 'year>2020', ['Year above 2020']], [{ artist: 'Rebecca Guay' }, 'a:"Rebecca Guay"', ['Art by Rebecca Guay']], [{ lang: 'fr' }, 'lang:fr', ['French']],
    [{ legalities: [{ status: 'banned', format: 'modern' }] }, 'banned:modern', ['Banned in Modern']], [{ games: ['arena'] }, 'game:arena', ['On Arena']], [{ isCommander: true }, 'is:commander', ['Can be a commander']],
    [{ traits: ['otag:removal', '-is:reserved'] }, 'otag:removal -is:reserved', ['Removal', 'Not Reserved List']],
    [{ traits: ['otag:removal', 'otag:ramp'], traitMode: 'any' }, '(otag:removal or otag:ramp)', ['Removal', 'Ramp']],
    [{ traits: ['is:fetchland', 'is:dual', 'is:borderless'] }, 'is:borderless (is:fetchland or is:dual)', ['Fetch land', 'Original dual land', 'Borderless']], // no land is two of these
    [{ raw: 'a or b' }, '(a or b)', ['a or b']],
  ];
  for (const [part, term, says] of each) {
    const b = { ...q.emptyBuilder(), ...part };
    assert.equal(s.askOf(s.emptyAsk({ b })), term);
    const cs = s.criteria(b);
    assert.deepEqual(cs.map((c) => c.says).sort(), [...says].sort());
    // Each one taken away in turn leaves nothing of the question.
    let left = b;
    for (let c = s.criteria(left); c.length; c = s.criteria(left)) left = c[0].off(left);
    assert.equal(s.askOf(s.emptyAsk({ b: left })), '', term);
  }
  // What is typed goes along; an "or" in it stays in brackets of its own.
  assert.equal(s.askOf(s.emptyAsk({ text: 't:elf or t:goblin', b: { ...q.emptyBuilder(), colors: ['G'] } })), '(t:elf or t:goblin) c>=g');
  // A project saved before these were there asks what it always did.
  const { traits, traitMode, loose, costExact, lore, lang, ...old } = q.emptyBuilder();
  assert.equal(q.buildQuery({ ...old, manaCost: '2WW', cardTypes: ['Creature'], sets: 'mh3 ltr' }, { format: 'commander', legalOnly: true, commander: null }), 't:creature m:2WW (s:mh3 or s:ltr) legal:commander -t:basic');
});

test('what is typed may mean a type, an ability, a set, an artist or a deck, and one tap makes it that', async () => {
  const { s, q } = await open();
  const f: S.Facts = {
    types: ['Goblin', 'Elf', 'Elder'], words: ['Haste', 'Landfall'], artists: ['Rebecca Guay', 'Rob Alexander'],
    sets: [{ code: 'mh3', name: 'Modern Horizons 3', date: '2024-06-14', icon: null, type: 'draft_innovation', cards: 1 }, { code: 'pmh3', name: 'Modern Horizons 3 Promos', date: '2024-06-14', icon: null, type: 'promo', cards: 1, parent: 'mh3' }],
  };
  const of = (t: string, own: any[] = []) => s.hints(t, f, own), named = (t: string) => of(t).map((h) => `${h.name} ${h.note}`);
  assert.deepEqual(named('goblin'), ['Goblin type']);
  assert.ok(named('guay').includes('Rebecca Guay artist') && named('modern hor').includes('Modern Horizons 3 set, 2024') && !named('modern hor').some((x) => /Promos/.test(x)));
  assert.ok(named('red goblin').includes('Goblin type')); // the last word
  const h = of('red goblin').find((x) => x.name === 'Goblin')!;
  assert.deepEqual([s.rest('Red Goblin', h), h.set!(q.emptyBuilder()).subtypes], ['Red', 'Goblin']);
  assert.deepEqual(h.set!({ ...q.emptyBuilder(), subtypes: 'goblin' }).subtypes, 'goblin'); // not twice
  assert.deepEqual(of('izzet').find((x) => x.note === 'colors')!.set!(q.emptyBuilder()).identity, ['U', 'R']);
  assert.equal(of('lumra', [{ name: 'Land time', note: 'your deck', to: '/x', also: 'Lumra, Bellow of the Woods' }])[0].to, '/x');
  assert.deepEqual([of('t:goblin'), of('g')], [[], []]); // Scryfall's own words are left alone
});

test('the card meant stands first, also for who spelled it wrong; the last searches are kept once each', async () => {
  const { s } = await open();
  const cards = ['Searing Soloist', 'Sol Ring', 'Solemn Offering', 'Lim-Dûl’s Vault'].map((name) => ({ name }));
  assert.deepEqual(s.bestFirst('sol ring', cards)[0].name, 'Sol Ring');
  assert.deepEqual(s.bestFirst('sol', cards).map((c) => c.name).slice(0, 2), ['Sol Ring', 'Solemn Offering']);
  assert.equal(s.bestFirst("lim-dul's", cards)[0].name, 'Lim-Dûl’s Vault');
  const names = ['Jace Beleren', 'Jace, Architect of Thought', 'Sol Ring', 'Atraxa, Praetors’ Voice', 'Archangel'];
  assert.deepEqual([s.closest('jace archtect', names), s.closest('sol rnig', names), s.closest('atraxa praetor voice', names), s.closest('counterspell', names), s.closest('', names)], ['Jace, Architect of Thought', 'Sol Ring', 'Atraxa, Praetors’ Voice', null, null]);
  for (const text of ['a', 'b', 'a']) s.remember(s.emptyAsk({ text }));
  s.remember(s.emptyAsk());
  assert.deepEqual(s.pastAsks().map((x) => x.text), ['a', 'b']);
  s.keepAsk(s.emptyAsk({ text: 'elf', order: 'new' }));
  assert.deepEqual([s.lastAsk().text, s.lastAsk().order, s.lastAsk().b.cardTypes], ['elf', 'new', []]);
});
