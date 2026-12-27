/**
 * The record types of Sort the Multiverse that the backup format grew from. Every app's storage
 * (`store.ts`) names them, so they live here, the same in every app's repository. Types only.
 */

export type Decision = 'keep' | 'cut' | 'maybe';
/** Swipe orders. Price and popularity are deliberately not offered. */
export type SortKey = 'type' | 'name' | 'cmc' | 'color' | 'random';

export interface CardFace {
  name: string;
  manaCost: string | null;
  typeLine: string | null;
  oracleText: string | null;
  power: string | null;
  toughness: string | null;
  loyalty: string | null;
}

export interface Card extends CardFace {
  /** Only its name is here so far (a restore without a connection); the rest comes from Scryfall. */
  waiting?: true;
  id: string;
  cmc: number;
  colors: string[];
  colorIdentity: string[];
  rarity: string | null;
  setName: string | null;
  prices: { usd: number | null; eur: number | null };
  edhrecRank: number | null;
  images: { normal: string | null; large: string | null; artCrop: string | null };
  backImages: { normal: string | null; large: string | null } | null;
  faces: CardFace[] | null;
  scryfallUri: string | null;
  decision?: Decision | null;
  /** Added to the project by a new-card check, and not decided yet. */
  isNew?: boolean;
  /** Added because it left the Commander ban list. */
  unbanned?: boolean;
  /** Your own note on it in this project. */
  note?: string;
}

export interface ProjectState {
  round: number;
  total: number; // cards to review this round
  reviewed: number;
  remaining: number;
  keep: number;
  cut: number;
  maybe: number;
  resolved: boolean;
  complete: boolean;
  deckFromPool: boolean;
  /** The daily-shuffle batch of the current round: how many of its cards are decided. */
  session: { done: number; size: number } | null;
  /** Today's goal: new decisions made today (any mode) out of the daily target. */
  today: { n: number; goal: number; done: boolean };
  /** The last 7 days, oldest first: whether the daily goal was met. */
  week: { date: string; done: boolean }[];
  /** New decisions a day over the last two weeks, today last. */
  days: { date: string; n: number }[];
  /** Cards added by a new-card check that are still waiting for a decision. */
  newCount: number;
  /** Per card type this round: cards to review and how many are decided. */
  byType: Record<string, { total: number; reviewed: number }>;
}

/** The printing chosen for one card of a finished deck. */
export interface PrintingPick {
  scryfallId: string;
  set: string; // set code, e.g. "mh3"
  setName: string;
  number: string; // collector number
  image: string | null;
  labels: string[];
  finishes: string[];
  foil: boolean; // a foil (or etched) copy is the one to buy
  own?: boolean; // already have it: left out of what is still to buy
}

// ---------- a project's saved search ----------

export type Op = '=' | '<' | '>' | '<=' | '>=' | '!=' | 'range';
export interface NumCrit {
  op: Op;
  a: string;
  b: string; // upper bound, only for "range"
}
export type ColorMode = 'exact' | 'including' | 'atmost';
export type AnyAll = 'any' | 'all';
export interface LegalityCrit {
  status: 'legal' | 'banned' | 'restricted';
  format: string;
}

export interface Builder {
  name: string;
  oracle: string;
  flavor: string;
  keywords: string;
  cardTypes: string[];
  cardTypeMode: AnyAll;
  supertypes: string[];
  subtypes: string;
  subtypeMode: AnyAll;
  colors: string[];
  colorMode: ColorMode;
  identity: string[];
  identityMode: ColorMode;
  mv: NumCrit;
  manaCost: string;
  produces: string[];
  power: NumCrit;
  toughness: NumCrit;
  loyalty: NumCrit;
  rarities: string[];
  sets: string;
  year: NumCrit;
  artist: string;
  legalities: LegalityCrit[];
  usd: NumCrit;
  eur: NumCrit;
  isCommander: boolean;
  games: string[];
  raw: string;
  /** Scryfall's own yes-or-no terms ("is:modal", "otag:removal"), with a minus where it must not be. */
  traits?: string[];
  traitMode?: AnyAll;
  /** The words of the rules text in any order, instead of as they are written. */
  loose?: boolean;
  /** The mana cost is exactly this, not only has it in it. */
  costExact?: boolean;
  /** A person or a place, in the name, the picture or the story. */
  lore?: string;
  lang?: string;
}
