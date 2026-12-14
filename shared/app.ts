/**
 * Which app this build is. Every app is built from the same code with its own id
 * (vite.config.ts sets __APP_ID__), and each one keeps its data apart:
 *
 *   hub     the old all-in-one app at the site root, kept until every section works in its own app
 *   magic   Sort the Multiverse, which takes over the site root after the move
 *   games, sports, health, organization   one folder each under the site root
 *
 * The hub and Magic use the original storage names, so the data already on the phone
 * (the root address) stays where it is. The other apps get their own database,
 * their own localStorage keys and their own GitHub backup file.
 */
export type AppId = 'hub' | 'magic' | 'games' | 'sports' | 'health' | 'organization';
declare const __APP_ID__: AppId;
export const APP_ID: AppId = __APP_ID__;

/** The hub and Magic share the original storage (database "sort-the-multiverse", keys "stm.*"). */
export const LEGACY = APP_ID === 'hub' || APP_ID === 'magic';

export interface AppInfo {
  id: Exclude<AppId, 'hub'>;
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
  { id: 'magic', name: 'Sort the Multiverse', short: 'Multiverse', description: 'Swipe through every card to build a Commander deck', dir: '', collections: ['cache:magic'] },
  { id: 'games', name: 'Games', short: 'Games', description: 'Playing, backlog, wishlist and news', dir: 'games', collections: ['games', 'setup', 'cache:gameevents', 'cache:gamenews'] },
  { id: 'sports', name: 'Sports', short: 'Sports', description: 'Sharks, Bears and Raptors', dir: 'sports', collections: ['sportsettings', 'cache:sports'] },
  { id: 'health', name: 'Health', short: 'Health', description: 'Workouts, runs, meals and routine', dir: 'health', collections: ['exercises', 'templates', 'workouts', 'runs', 'runsettings', 'healthsettings', 'routine', 'food', 'mealweeks', 'mealprefs', 'cache:run', 'cache:exercisedb'] },
  { id: 'organization', name: 'Organization', short: 'Organization', description: 'Calendar and tasks', dir: 'organization', collections: ['calevents'] },
];
export const appInfo = (id: AppInfo['id']) => APPS.find((a) => a.id === id)!;
export const THIS_APP: AppInfo | null = APP_ID === 'hub' ? null : appInfo(APP_ID);

/** Whether a collection of the "items" store belongs to this app (the hub keeps everything). */
export const ownsCollection = (col: string) => LEGACY || !!THIS_APP?.collections.includes(col);

export const DB_NAME = LEGACY ? 'sort-the-multiverse' : `stm-${APP_ID}`;
/** localStorage key for this app's own settings (backup state, GitHub token). */
export const lsKey = (k: string) => (LEGACY ? `stm.${k}` : `stm.${APP_ID}.${k}`);
export const GIST_FILE = LEGACY ? 'sort-the-multiverse-backup.txt' : `stm-${APP_ID}-backup.txt`;
export const GIST_LABEL = LEGACY ? 'Sort the Multiverse backup' : `${THIS_APP!.name} backup`;

/** Link to another app from this one (all apps sit under the same site root). */
export function appUrl(id: AppInfo['id']): string {
  const up = LEGACY ? './' : '../';
  const dir = appInfo(id).dir;
  return dir ? `${up}${dir}/` : up;
}
