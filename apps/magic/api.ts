import type { Builder, Card, Decision, ProjectState, SortKey } from '../../shared/magic';

export type { Card, CardFace, Decision, PrintingPick, ProjectState, SortKey } from '../../shared/magic';

export interface Project {
  id: number;
  name: string;
  query: string;
  builder: Partial<Builder>;
  format: string | null;
  commander: Card | null;
  sort: SortKey;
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
  /** What the deck is about, in the owner's own words. */
  tags: string[];
  /** Only the first project in the priority order has the daily goal. */
  dailyGoal: boolean;
  /** The basic lands planned for the deck, and the places it has beside its commander. */
  lands: number;
  room: number;
  state: ProjectState | null;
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
  undecided: number;
}

export interface NewProject {
  name: string;
  query: string;
  builder: Builder;
  format: string | null;
  commanderId: string | null;
  sort: SortKey;
}

export { api } from './store';

export const DECISION_META: Record<Decision, { label: string; color: string }> = {
  keep: { label: 'Keep', color: 'var(--keep)' },
  cut: { label: 'Cut', color: 'var(--cut)' },
  maybe: { label: 'Maybe', color: 'var(--maybe)' },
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

/** How many of the table's hundred marks are lit for a project: its cards that are decided, or while they are being fetched, those that have come. */
export const marksOf = (p: Project): number | null => (p.state ? (p.state.reviewed / Math.max(1, p.state.total)) * 100 : p.status === 'loading' && p.load.total ? (p.load.fetched / p.load.total) * 100 : null);

/** Under a deck's name: who leads it, or its format when the deck is named after them. */
export const underName = (p: Project) => (p.commander && p.commander.name !== p.name ? p.commander.name : formatName(p.format));

/** A small landscape picture of the project's art, for thumbnails. */
export const projectThumb = (p: Project) => p.art?.image ?? p.commander?.images.artCrop ?? null;
