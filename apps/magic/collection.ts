/**
 * The four parts of the collection: single cards, your decks, precons, and decks for other ways to play.
 * A project that is finished stands among your decks without being copied: it stays where it was made, in
 * the Forge, and what changes there changes here.
 */
import { api, type Project } from './api';
import { categoryOf } from './cards';
import { decks, forging, isBasic, opened, shelfOf, type OwnDeck, type Opened, type Shelf } from './decks';

export type Part = 'cards' | Shelf;
export const PARTS: [Part, string][] = [['cards', 'Cards'], ['decks', 'Decks'], ['precons', 'Precons'], ['other', 'Other']];
export const partTo = (p: Part) => `/magic/collection?of=${p}`;

/** Every card decided and few enough kept: a deck. */
export const isDone = (p: Project) => p.status === 'ready' && !!p.state?.complete && !p.state.remaining;

/** A finished project as a deck: its commander, its kept cards in the printings chosen for them, its basic lands. */
export async function fromProject(p: Project): Promise<Opened> {
  const [d, deck] = await Promise.all([api.deckCards(p.id), api.deck(p.id)]);
  const lands = Object.entries(deck.lands).filter(([, n]) => n > 0).map(([name, n]) => ({ id: `land:${name}`, name, cat: 'Lands' as const, n }));
  const own: OwnDeck = {
    id: `p${p.id}`, name: p.name, createdAt: p.createdAt, shelf: 'decks', leaders: d.commanderId ? [d.commanderId] : [], art: p.art,
    cards: [...d.cards.map((c) => ({ id: c.id, name: c.name, cat: categoryOf(c.typeLine), n: 1, ...(d.picks[c.id] ? { pick: d.picks[c.id] } : {}) })), ...lands],
  };
  return { ...opened(own, new Map(d.cards.map((c) => [c.id, c]))), project: p.id };
}
/** Cards of a deck that have a price of their own to ask for: a basic land without a printing is any of a thousand. */
export const priced = (x: Opened) => x.deck.cards.filter((c) => c.pick || !isBasic(c));

/** The decks begun in the Forge without the swiping, as long as they are not a hundred cards. */
export const inForge = async (): Promise<Opened[]> => (await decks.all()).filter((x) => forging(x.deck));

/** Every deck of the collection, the newest first in each of its places. */
export async function shelves(): Promise<Record<Shelf, Opened[]>> {
  const [own, projects] = await Promise.all([decks.all(), api.projects()]);
  const done = await Promise.all(projects.filter(isDone).map(fromProject));
  const out: Record<Shelf, Opened[]> = { decks: done, precons: [], other: [] };
  for (const x of own) if (!forging(x.deck)) out[shelfOf(x.deck)].push(x);
  out.decks.sort((a, b) => b.deck.createdAt.localeCompare(a.deck.createdAt));
  return out;
}
