/**
 * Which app this build is. Every app is built from the same code with its own id
 * (vite.config.ts sets __APP_ID__), and each one keeps its data apart. Magic (Sort the
 * Multiverse, at the site root) keeps the original storage names, so the data that was
 * on the phone before the split stayed where it was; the other apps have their own.
 */
export type AppId = 'magic' | 'games' | 'sports' | 'health' | 'organization';
declare const __APP_ID__: AppId;
export const APP_ID: AppId = __APP_ID__;

/** Magic uses the original storage (database "sort-the-multiverse", keys "stm.*", the original gist file). */
export const LEGACY = APP_ID === 'magic';

export interface AppInfo {
  id: AppId;
  name: string;
  /** The name under the home-screen icon (iPhone shows about 12 characters). */
  short: string;
  description: string;
  /** Folder under the site root ('' = the root itself). */
  dir: string;
  /** Collections of the shared "items" store that belong to this app (see shared/db.ts). */
  collections: string[];
}

export const APPS: AppInfo[] = [
  { id: 'magic', name: 'Sort the Multiverse', short: 'Multiverse', description: 'Swipe through every card to build a Commander deck', dir: '', collections: ['mtggames', 'decks', 'owned', 'cache:magic'] },
  { id: 'games', name: 'Games', short: 'Games', description: 'Playing, backlog, wishlist and news', dir: 'games', collections: ['games', 'setup', 'gamesettings', 'cache:gameevents', 'cache:gamenews', 'cache:gameposts', 'cache:gameinfo', 'cache:gameshop', 'cache:gamefree', 'cache:gamefinds', 'cache:gameawards', 'cache:steam'] },
  { id: 'sports', name: 'Sports', short: 'Sports', description: 'Sharks, Bears and Raptors', dir: 'sports', collections: ['sportsettings', 'parlays', 'cache:sports'] },
  { id: 'health', name: 'Health', short: 'Health', description: 'Workouts, runs, meals and routine', dir: 'health', collections: ['exercises', 'templates', 'workouts', 'runs', 'runsettings', 'healthsettings', 'routine', 'routineDays', 'food', 'mealweeks', 'mealprefs', 'foodplan', 'shopweeks', 'weights', 'cache:run', 'cache:exercisedb'] },
  { id: 'organization', name: 'Organization', short: 'Organization', description: 'Calendar and tasks', dir: 'organization', collections: ['calevents'] },
];
export const appInfo = (id: AppInfo['id']) => APPS.find((a) => a.id === id)!;
export const THIS_APP: AppInfo = appInfo(APP_ID);

/**
 * Whether a collection of the "items" store belongs to this app. Only these are backed up and
 * restored. (Magic's database still holds the other sections' records from before the split;
 * they are left alone and no longer backed up there.)
 */
export const ownsCollection = (col: string) => THIS_APP.collections.includes(col);

export const DB_NAME = LEGACY ? 'sort-the-multiverse' : `stm-${APP_ID}`;
/** localStorage key for this app's own settings (backup state, GitHub token). */
export const lsKey = (k: string) => (LEGACY ? `stm.${k}` : `stm.${APP_ID}.${k}`);
export const GIST_FILE = LEGACY ? 'sort-the-multiverse-backup.txt' : `stm-${APP_ID}-backup.txt`;
export const GIST_LABEL = LEGACY ? 'Sort the Multiverse backup' : `${THIS_APP.name} backup`;
