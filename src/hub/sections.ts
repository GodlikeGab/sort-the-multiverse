/**
 * The hub's sections. Each one gets a tile on the home screen and lives under
 * its own route. A section is switched on by setting `ready: true` once built.
 *
 * Storage: all sections share the one IndexedDB database ("sort-the-multiverse",
 * kept under that name so existing data stays put). A new section adds its own
 * object stores in a new database version (see getDb in src/store.ts) and its
 * data is added to the backup snapshot, so backups and restores cover the whole hub.
 */
export interface Section {
  id: 'magic' | 'games' | 'health' | 'sports' | 'calendar';
  title: string;
  subtitle: string;
  path: string;
  ready: boolean;
}

export const SECTIONS: Section[] = [
  { id: 'magic', title: 'Magic', subtitle: 'Sort the Multiverse', path: '/magic', ready: true },
  { id: 'games', title: 'Games', subtitle: 'Library, wishlist and news', path: '/games', ready: true },
  { id: 'health', title: 'Health', subtitle: 'Lifts, runs and routine', path: '/health', ready: true },
  { id: 'sports', title: 'Sports', subtitle: 'Sharks, Bears, Raptors', path: '/sports', ready: true },
  { id: 'calendar', title: 'Calendar', subtitle: 'Say it, it is saved', path: '/calendar', ready: true },
];
