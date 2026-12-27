/**
 * The Apprentice: from an idea in a few words to cards for it. No machine writes here: an idea is one of
 * EDHREC's themes, one of the RECIPES below (ideas no theme covers, each a handful of searches), or simply
 * the words that were typed, looked for in the names, types and rules of all cards. Beside the idea stand
 * the things every deck needs (NEEDS). What it proposes is always the most played first, because it is
 * asked for a recommendation; the swiping never sees any of this.
 */
import type { Card } from './api';
import { categoryOf } from './cards';
import { planOf, planOfTheme, allThemes, frontOf, pictureAt, type Rec, type Theme } from './edhrec';
import { fetchAny, isRealCard, searchFirstPage, toCard } from './scryfall';

export type Idea = { kind: 'theme'; slug: string; name: string } | { kind: 'recipe'; slug: string; name: string } | { kind: 'words'; name: string };
export interface Recipe { slug: string; name: string; note: string; /** Words that mean it. */ words: string; parts: [string, string][] }

export const RECIPES: Recipe[] = [
  { slug: 'mini-games', name: 'Mini-games', note: 'Coins, dice, votes, guesses and bets', words: 'mini game games minigame minigames random luck lucky chance gamble gambling casino bet bets betting dice coin coins vote votes guess guessing party fun', parts: [
    ['Games and bets', 'otag:minigame'], ['Coins', 'otag:coin-flip or o:/flips? .*coins?/'], ['Dice', 'o:/rolls? .*(d4|d6|d8|d10|d12|d20|dice|die)/'], ['Votes', 'o:vote or o:votes'],
    ['Guesses and secrets', 'o:/guess|two piles|secretly|chooses? a number/ or o:"choose a card name"'], ['At random', 'o:"at random"'], ['Clashes', 'o:clash or o:"planar die"']] },
  { slug: 'surprises', name: 'Surprises', note: 'Nobody knows what comes next, not even you', words: 'surprise surprises random randomness chaos chaotic unpredictable crazy wild anything mystery', parts: [
    ['Off the top', 'o:/(exile|reveal)s? cards from the top of/ o:until -kw:cascade -kw:discover'], ['Cascade and discover', 'kw:cascade or kw:discover'], ['At random', 'o:"at random"'],
    ['New hands', 'o:/draws? that many cards|discards? (their|your) hand/ o:"each player"'], ['Everything changes', 'o:"exchange" or o:/shuffles? .* into .* librar.* reveals?/'], ['Coins and dice', 'otag:coin-flip or o:/rolls? .*(d6|d20|dice|die)/']] },
  { slug: 'strange-wins', name: 'Strange ways to win', note: 'Cards that say you win, or that somebody loses', words: 'win wins winning strange odd weird alternative alternate combo victory instant', parts: [
    ['You win', 'otag:alternate-win-condition'], ['They lose', 'o:/(player|opponent|they) loses? the game/'], ['Finds them', 'otag:tutor -t:land -otag:ramp'], ['Keeps you alive', 'o:"can\'t attack you" or o:"prevent all combat damage" or o:/don\'t lose the game|can\'t lose the game/']] },
  { slug: 'doubles', name: 'Double everything', note: 'Twice the damage, tokens, counters and mana', words: 'double doubles doubling twice multiply big numbers huge more exponential', parts: [
    ['Doubles', 'o:"double" -kw:"double strike"'], ['Twice as many', 'o:/twice that many|twice that much/'], ['Triggers twice', 'o:"triggers an additional time"'], ['Copies', 'o:"token that\'s a copy" or o:"copy that spell"']] },
  { slug: 'deals', name: 'Deals and offers', note: 'Make the others choose, share and argue', words: 'deal deals offer offers politics political bargain negotiate diplomacy friends social talk', parts: [
    ['Offers', 'o:"tempting offer" or o:"each opponent may" or o:"any opponent may"'], ['Votes', 'o:vote or o:votes'], ['For everyone', 'o:"each player" (o:draws or o:creates or o:gains)'], ['Monarch and initiative', 'o:monarch or o:"the initiative"'], ['Go fight the others', 'o:goad or o:"attacks each combat if able"'], ['Hard choices', 'o:"villainous choice" or o:/unless (that|its|their) .* pays?/']] },
  { slug: 'stories', name: 'Tell a story', note: 'Sagas, adventures, rooms and dungeons', words: 'story stories tale tales book saga sagas adventure adventures dungeon dungeons quest rpg roleplay lore fantasy', parts: [
    ['Sagas', 't:saga'], ['Adventures', 'is:adventure'], ['Dungeons', 'o:"venture into the dungeon" or o:undercity'], ['Classes', 't:class'], ['Rooms and cases', 't:room or t:case'], ['For the storyteller', 'o:"historic" or o:"chapter ability" or o:"lore counter" -t:saga']] },
  { slug: 'hidden', name: 'Hidden cards', note: 'Face down, foretold, tucked away until it is time', words: 'hidden hide secret secrets face down facedown trap traps mystery bluff ninja spy', parts: [
    ['Face down', 'kw:morph or kw:disguise or kw:manifest or kw:cloak or o:"manifest dread"'], ['For later', 'kw:hideaway or kw:foretell or kw:plot'], ['Suspended', 'kw:suspend or o:"time counter"'], ['Better face down', 'o:"face-down" or o:"turned face up"']] },
  { slug: 'top-deck', name: 'Off the top', note: 'Play what lies on your library', words: 'top library deck topdeck luck future', parts: [
    ['Play from the top', 'o:"from the top of your library" (o:play or o:cast) -kw:cascade'], ['See the top', 'o:"top card of your library revealed" or o:"look at the top card of your library any time"'], ['Set it up', 'kw:scry or o:/put .* on top of your library/ -t:land']] },
];
/** What every deck needs, and about how many cards of it. */
export interface Need { key: string; name: string; aim: number; ask: string }
export const NEEDS: Need[] = [
  { key: 'mana', name: 'Mana', aim: 10, ask: 'otag:ramp -t:land' },
  { key: 'cards', name: 'More cards', aim: 10, ask: '(otag:draw-engine or otag:pure-draw) -otag:ramp -t:land' },
  { key: 'answers', name: 'Answers', aim: 8, ask: '(otag:spot-removal or otag:counterspell) -otag:board-wipe -t:land' },
  { key: 'wipes', name: 'Clear the table', aim: 3, ask: 'otag:board-wipe -t:land' },
  { key: 'shelter', name: 'Protection', aim: 3, ask: 'otag:protects-creature -otag:counterspell -t:land' },
  { key: 'lands', name: 'Lands', aim: 37, ask: 't:land -t:basic' },
];

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9+/ -]+/g, ' ').trim();
const SMALL = new Set('a an and are as at be by can cards card commander deck decks do every everything for from i in is it lot lots make many me my of on or possible s that the them things theme to want with where who like about all just really stuff'.split(' '));
/** What the words typed could mean, the nearest first: a recipe or a theme by its name, then by a word of it. */
export function ideasFor(typed: string, themes: Theme[]): Idea[] {
  const q = plain(typed), words = q.split(/[\s/-]+/).filter((w) => w.length > 1 && !SMALL.has(w));
  if (!q) return [];
  const stem = (w: string) => (w.length > 4 ? w.replace(/(ies|es|s)$/, '') : w.replace(/s$/, ''));
  // Only the last word may still be on its way.
  const hit = (own: string[]) => words.reduce((n, w, i) => n + (own.some((x) => x === w) ? 2 : own.some((x) => stem(x) === stem(w)) ? 1.5 : i === words.length - 1 && w.length > 2 && own.some((x) => x.startsWith(w)) ? 1 : 0), 0);
  const all: [number, Idea][] = [
    ...RECIPES.map((r): [number, Idea] => [(plain(r.name).startsWith(q) ? 5 : 0) + hit([...plain(r.name).split(/[\s-]+/), ...r.words.split(' ')]) * 1.1, { kind: 'recipe', slug: r.slug, name: r.name }]),
    ...themes.map((t, i): [number, Idea] => [(plain(t.name) === q ? 9 : plain(t.name).startsWith(q) ? 4 : 0) + hit(plain(t.name).split(/[\s/-]+/)) - i / 2000, { kind: 'theme', slug: t.slug, name: t.name }]),
  ];
  return all.filter(([n]) => n > 0.5).sort((a, b) => b[0] - a[0]).slice(0, 8).map(([, i]) => i);
}

/** A card proposed: EDHREC's with its figures, or Scryfall's with its text. */
export interface Offer { id: string; name: string; image: string; rec?: Rec; card?: Card; /** One of the few the official brackets count as the strongest. */ strong?: boolean; land?: boolean }
export interface Bin { key: string; name: string; offers: Offer[] }
export const offered = (r: Rec): Offer => ({ id: r.id, name: r.name, image: pictureAt(r.id), rec: r });
const ofRaw = (raw: any): Offer => { const card = toCard(raw); return { id: raw.id, name: card.name, image: card.images.normal ?? pictureAt(raw.id), card, strong: raw.game_changer === true, land: categoryOf(card.typeLine) === 'Lands' }; };

const seen = new Map<string, Promise<Offer[]>>();
/** The most played cards a search finds in these colors. Asked once while the app is open. */
export function look(ask: string, colors: string[]): Promise<Offer[]> {
  const q = `(${ask}) legal:commander game:paper id<=${colors.join('') || 'c'}`;
  const had = seen.get(q);
  if (had) return had;
  const job = searchFirstPage(q, 'edhrec').then((p) => p.cards.filter(isRealCard).map(ofRaw));
  seen.set(q, job);
  job.catch(() => seen.delete(q));
  return job;
}

const texts = new Map<string, Offer>();
/** The texts of cards that are known only by a printing, 75 at a time. */
export async function readUp(offers: Offer[]): Promise<Map<string, Offer>> {
  const open = [...new Set(offers.filter((o) => !o.card && !texts.has(o.id)).map((o) => o.id))];
  for (let i = 0; i < open.length; i += 75) for (const raw of await fetchAny(open.slice(i, i + 75).map((id) => ({ id })))) texts.set(raw.id, ofRaw(raw));
  return new Map(offers.map((o) => [o.id, o.card ? o : { ...o, ...pick(texts.get(o.id)) }]));
}
const pick = (o: Offer | undefined) => (o ? { card: o.card, strong: o.strong, land: o.land } : {});
export const cardOf = async (o: Offer): Promise<Card> => {
  const c = (await readUp([o])).get(o.id)?.card;
  if (!c) throw new Error('This card isn’t at Scryfall');
  return c;
};

/** The parts of an idea. A theme is taken from the decks of this very commander where there are some, else from all in its colors. */
export async function binsOf(idea: Idea, leaders: string[], colors: string[]): Promise<{ bins: Bin[]; asks?: [string, string][]; whose?: 'commander' | 'colors' }> {
  if (idea.kind === 'theme') {
    const own = await planOf(leaders, idea.slug), plan = own ?? (await planOfTheme(idea.slug, colors));
    return { bins: (plan?.drawers ?? []).map((d) => ({ key: d.tag, name: d.name, offers: d.cards.map(offered) })), whose: own ? 'commander' : 'colors' };
  }
  const recipe = idea.kind === 'recipe' ? RECIPES.find((r) => r.slug === idea.slug) : null;
  return { bins: [], asks: recipe?.parts ?? wordParts(idea.name) };
}
/** Words that are nobody's theme: where cards say them, are named so, or are such a thing. */
export function wordParts(typed: string): [string, string][] {
  const words = plain(typed).split(/\s+/).filter((w) => w && !SMALL.has(w)).slice(0, 5), all = words.length ? words : plain(typed).split(/\s+/).slice(0, 5);
  const each = (k: string) => all.map((w) => `${k}:"${w}"`).join(' ');
  const tag = all.join('-');
  return [['All together', `(${each('o')}) or (${each('name')}) or (${each('t')}) or otag:${tag}`], ['In the rules', each('o')], ['In the name', each('name')], ['In the type', each('t')], ...(all.length > 1 ? [['One of the words', all.map((w) => `o:"${w}" or t:"${w}" or name:"${w}"`).join(' or ')] as [string, string]] : [])];
}
export { allThemes };

/** How many lands that are not basic a deck of so many colors plays. */
const SPECIAL = [10, 9, 14, 20, 25, 28];
/** Not in a deck nobody asked for it in: the strongest few, and what costs more than this (US dollars). */
const DEAR = 12;
/**
 * Which cards would fill a deck of a hundred: first what every deck needs, as far as it is not there yet,
 * then the idea, every part of it in turn. Names are how cards of the two sources are told apart. What is
 * left over are places for basic lands.
 */
export function fillUp(have: { name: string; land: boolean; n: number }[], needs: Record<string, Offer[]>, idea: Bin[], colors: number, size = 100): { take: Offer[]; basics: number } {
  const names = new Set(have.map((c) => frontOf(c.name))), count = have.reduce((n, c) => n + c.n, 0);
  const take: Offer[] = [], room = Math.max(0, size - count);
  const fine = (o: Offer) => !names.has(frontOf(o.name)) && !o.strong && (o.card?.prices?.usd ?? 0) <= DEAR && !!o.card;
  const add = (o: Offer) => { names.add(frontOf(o.name)); take.push(o); };
  const lands = have.filter((c) => c.land).reduce((n, c) => n + c.n, 0), landAim = NEEDS.find((n) => n.key === 'lands')!.aim;
  const landRoom = Math.min(room, Math.max(0, landAim - lands)), spells = room - landRoom;
  for (const need of NEEDS) {
    if (need.key === 'lands') continue;
    const list = needs[need.key] ?? [], inIt = list.filter((o) => names.has(frontOf(o.name))).length;
    // Some of what the idea brings does this too, so the table is not laid quite full.
    let open = Math.min(Math.max(0, Math.round(need.aim * 0.8) - inIt), spells - take.length);
    for (const o of list) { if (open <= 0) break; if (fine(o)) { add(o); open--; } }
  }
  const parts = idea.map((b) => b.offers.filter((o) => !o.land)).filter((l) => l.length), at = parts.map(() => 0);
  for (let moved = true; moved && take.length < spells;) {
    moved = false;
    parts.forEach((list, k) => {
      while (at[k] < list.length && take.length < spells) { const o = list[at[k]++]; if (fine(o)) { add(o); moved = true; break; } }
    });
  }
  // An idea too small for a whole deck: more of what every deck can use.
  for (const o of NEEDS.flatMap((n) => (n.key === 'lands' ? [] : needs[n.key] ?? []))) { if (take.length >= spells) break; if (fine(o)) add(o); }
  let special = Math.min(landRoom, Math.max(0, SPECIAL[colors] - have.filter((c) => c.land && c.n === 1).length));
  // With one color, a land that finds or makes any color does nothing a basic one does not.
  const idle = (o: Offer) => colors < 2 && /any color|color identity|basic land card/i.test(o.card?.oracleText ?? '');
  for (const o of needs.lands ?? []) { if (special <= 0) break; if (fine(o) && !idle(o)) { add(o); special--; } }
  return { take, basics: Math.max(0, room - take.length) };
}
