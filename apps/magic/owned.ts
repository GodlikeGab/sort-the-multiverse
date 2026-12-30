/**
 * The single cards you own, outside any deck: one record for each printing and finish, with how many.
 * In the collection `owned` of the `items` store, so backed up like the decks; the card texts lie in
 * `cards`. A card's record holds what the list sorts and filters by, so that thousands open at once.
 */
import { change, get, list, put, putMany, remove } from '../../shared/db';
import type { Card, PrintingPick } from './api';
import { expectLess } from '../../shared/autosave';
import { categoryOf, type Category } from './cards';
import { learn, type Single } from './decks';

export const OWNED = 'owned';
export interface Owned {
  /** The printing's Scryfall id, with a * where it is foil. */
  id: string;
  /** The card's oracle id. */
  card: string;
  name: string; n: number; pick: PrintingPick;
  cat: Category; colors: string[]; cmc: number;
  /** When it came in. */
  at: string;
}
export const ownedId = (p: PrintingPick) => `${p.scryfallId}${p.foil ? '*' : ''}`;
const record = (c: Card, pick: PrintingPick, n: number, at: string): Owned => ({ id: ownedId(pick), card: c.id, name: c.name, n, pick, cat: categoryOf(c.typeLine), colors: c.colors, cmc: c.cmc, at });

export const owned = {
  all: () => list<Owned>(OWNED),
  of: (pick: PrintingPick) => get<Owned>(OWNED, ownedId(pick)),
  /** So many more (or fewer) of one printing, as it stands in storage; the last one gone takes it out. */
  async step(card: Card, pick: PrintingPick, by: number): Promise<void> {
    await learn([card]);
    const id = ownedId(pick);
    let none = false;
    await change<Owned>(OWNED, id, (now) => {
      const n = (now?.n ?? 0) + by;
      none = !!now && n <= 0;
      return n > 0 ? { ...record(card, pick, n, now?.at ?? new Date().toISOString()) } : null;
    });
    if (none) { expectLess(); await remove(OWNED, id); }
  },
  /** Puts one back as it was before it was taken out. */
  putBack: (o: Owned) => put(OWNED, o),
  /** Many at once, on top of what is there. */
  async addAll(cards: Single[]): Promise<void> {
    const had = new Map((await owned.all()).map((o) => [o.id, o])), now = Date.now();
    await putMany(OWNED, cards.map((c, i) => { const was = had.get(ownedId(c.pick)); return record(c.card, c.pick, c.n + (was?.n ?? 0), was?.at ?? new Date(now - i).toISOString()); }));
  },
};
