/** The cards of a deck in the order one likes, in the groups that order makes. Only for decks that are decided: the swiping has its own (store.ts). */
import type { Card } from './api';
import { CATEGORIES } from './cards';
import type { DeckCard } from './decks';

export type Order = 'type' | 'name' | 'mana' | 'price' | 'color' | 'rarity' | 'set';
export const ORDERS: [Order, string][] = [['type', 'By type'], ['name', 'By name'], ['mana', 'By mana value'], ['price', 'By price'], ['color', 'By color'], ['rarity', 'By rarity'], ['set', 'By set']];
export interface Group { /** Empty where the order makes no groups. */ name: string; cards: DeckCard[]; /** How many cards that is, each as often as it is there. */ n: number }

const COLOR: Record<string, string> = { W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green' };
const COLOR_ORDER = [...Object.values(COLOR), 'Several colors', 'Colorless', 'Lands'];
const RARITY: Record<string, string> = { mythic: 'Mythic', special: 'Special', bonus: 'Special', rare: 'Rare', uncommon: 'Uncommon', common: 'Common' };
const RARITY_ORDER = ['Mythic', 'Special', 'Rare', 'Uncommon', 'Common', 'Unknown'];
const byName = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'base' });

/** The colors in what a card costs, or that it says it is; never those of its text alone. */
function colorOf(c: DeckCard, k: Card | undefined) {
  if (c.cat === 'Lands') return 'Lands';
  const of = k?.colors ?? [];
  return of.length > 1 ? 'Several colors' : COLOR[of[0]] ?? 'Colorless';
}

/**
 * `priceOf` says what one costs: null where the market has no price, undefined while it is asked for;
 * both stand last, whichever way round. `back` turns the order round, and what is inside the groups with it.
 */
export function ordered(cards: DeckCard[], of: Map<string, Card>, by: Order, back: boolean, priceOf: (c: DeckCard) => number | null | undefined): Group[] {
  const turn = back ? -1 : 1, name = (a: DeckCard, b: DeckCard) => byName(a.name, b.name);
  const sum = (cs: DeckCard[]) => cs.reduce((n, c) => n + c.n, 0);
  if (by === 'name') return cards.length ? [{ name: '', cards: [...cards].sort((a, b) => turn * name(a, b)), n: sum(cards) }] : [];
  if (by === 'price') {
    const cost = (c: DeckCard) => priceOf(c) ?? null;
    return cards.length ? [{ name: '', n: sum(cards), cards: [...cards].sort((a, b) => {
      const p = cost(a), q = cost(b);
      return p === null || q === null ? Number(p === null) - Number(q === null) || name(a, b) : turn * (q - p) || name(a, b);
    }) }] : [];
  }
  const mv = (c: DeckCard) => Math.floor(of.get(c.id)?.cmc ?? 0);
  const [groupOf, order]: [(c: DeckCard) => string, ((a: string, b: string) => number)] =
    by === 'type' ? [(c) => c.cat, (a, b) => CATEGORIES.indexOf(a as DeckCard['cat']) - CATEGORIES.indexOf(b as DeckCard['cat'])]
      : by === 'mana' ? [(c) => (c.cat === 'Lands' ? 'Lands' : `${mv(c)} mana`), (a, b) => (a === 'Lands' ? 99 : parseInt(a, 10)) - (b === 'Lands' ? 99 : parseInt(b, 10))]
        : by === 'color' ? [(c) => colorOf(c, of.get(c.id)), (a, b) => COLOR_ORDER.indexOf(a) - COLOR_ORDER.indexOf(b)]
          : by === 'rarity' ? [(c) => RARITY[of.get(c.id)?.rarity ?? ''] ?? 'Unknown', (a, b) => RARITY_ORDER.indexOf(a) - RARITY_ORDER.indexOf(b)]
            : [(c) => c.pick?.setName ?? of.get(c.id)?.setName ?? 'Any printing', byName];
  const groups = new Map<string, DeckCard[]>();
  for (const c of cards) { const g = groupOf(c); groups.get(g)?.push(c) ?? groups.set(g, [c]); }
  // Inside a group by name; by type the cheap ones to cast come first, as one lays a deck out.
  const inside = by === 'type' ? (a: DeckCard, b: DeckCard) => mv(a) - mv(b) || name(a, b) : name;
  return [...groups].sort(([a], [b]) => turn * order(a, b)).map(([g, cs]) => ({ name: g, cards: cs.sort((a, b) => turn * inside(a, b)), n: sum(cs) }));
}
