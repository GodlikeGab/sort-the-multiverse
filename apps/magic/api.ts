import type { Builder } from './query';

/** 'bad' is retired (old data is converted to 'cut'); it stays in the type for old records. */
export type Decision = 'keep' | 'cut' | 'maybe' | 'bad';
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
}

export interface ProjectState {
  round: number;
  total: number; // cards to review this round
  reviewed: number;
  remaining: number;
  keep: number;
  cut: number;
  maybe: number;
  bad: number;
  hidden: number; // hidden by the global bad list
  deckSize: number;
  commanderCount: number;
  target: number; // non-basic cards wanted
  toCut: number;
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

export interface Project {
  id: number;
  name: string;
  query: string;
  builder: Partial<Builder>;
  format: string | null;
  deckSize: number;
  commander: Card | null;
  sort: SortKey;
  ignoreBad: boolean;
  basics: Record<string, number>;
  status: 'loading' | 'ready' | 'error';
  load: { fetched: number; total: number; error: string | null; warning?: string | null };
  createdAt: string;
  lastActivityAt: string | null;
  /** When Scryfall was last asked for new cards matching this project's search. */
  scannedAt: string | null;
  /** The most recent batch of cards a check added. */
  lastAdded: { at: string; count: number; names: string[]; /** Of those, cards just taken off the Commander ban list. */ unbanned?: string[] } | null;
  /** The ban list at the last full check (see `api.scanNewCards`). */
  bansKey: string | null;
  /** Position in the owner's priority order (1 = first). */
  priority: number;
  /** The art shown for the project; null = the commander's default art. */
  art: { image: string; card?: string; label: string } | null;
  /** Only the first project in the priority order has the daily goal. */
  dailyGoal: boolean;
  state: ProjectState | null;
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
}

export interface RoundInfo {
  number: number;
  status: 'active' | 'closed';
  startedAt: string;
  closedAt: string | null;
  pool: number;
  keep: number;
  cut: number;
  maybe: number;
  bad: number;
  hidden: number;
  undecided: number;
}

export interface NewProject {
  name: string;
  query: string;
  builder: Builder;
  format: string | null;
  deckSize: number;
  commanderId: string | null;
  sort: SortKey;
}

export { api } from './store';

export const DECISION_META: Record<Decision, { label: string; arrow: string; color: string }> = {
  keep: { label: 'Keep', arrow: '→', color: 'var(--keep)' },
  cut: { label: 'Cut', arrow: '←', color: 'var(--cut)' },
  maybe: { label: 'Maybe', arrow: '↑', color: 'var(--maybe)' },
  bad: { label: 'Bad', arrow: '↓', color: 'var(--bad)' },
};

export const FORMATS = [
  'commander', 'standard', 'pioneer', 'modern', 'legacy', 'vintage', 'pauper', 'brawl',
  'standardbrawl', 'historic', 'timeless', 'alchemy', 'oathbreaker', 'paupercommander',
  'duel', 'premodern', 'oldschool', 'predh', 'penny', 'gladiator',
];
const FORMAT_NAMES: Record<string, string> = {
  standardbrawl: 'Standard Brawl',
  paupercommander: 'Pauper Commander',
  predh: 'PreDH',
  oldschool: 'Old School',
  duel: 'Duel Commander',
};
export const formatName = (f: string | null | undefined) =>
  !f ? 'No format' : FORMAT_NAMES[f] ?? f.charAt(0).toUpperCase() + f.slice(1);

/**
 * The picture for a project banner: the whole card of the chosen printing (or the
 * commander's), never a crop. Choices made before this existed stored only the art
 * crop; Scryfall serves every size of a printing under the same path, so the card
 * image is found by swapping the size folder.
 */
export function projectCardImage(p: Project): string | null {
  if (p.art) return p.art.card ?? p.art.image.replace('/art_crop/', '/large/');
  return p.commander?.images.large ?? p.commander?.images.normal ?? null;
}

/** A small landscape picture of the project's art, for thumbnails. */
export const projectThumb = (p: Project) => p.art?.image ?? p.commander?.images.artCrop ?? null;

export const money = (n: number | null | undefined, sym = '$') =>
  n == null ? '—' : `${sym}${n.toFixed(2)}`;
