/**
 * Storage for the `items` collections: every record of Games, Health and Sports, and Magic's finished games.
 *
 * Everything lives in the shared IndexedDB database, in one "items" store keyed
 * by [collection, id]. Collections whose name starts with "cache:" hold data that
 * can be fetched again (news, scores, the exercise library) and are left out of
 * backups. Every write tells the automatic backup about the change.
 */
import { useEffect, useState } from 'react';
import { lsKey } from './app';
import { getDb, notifyChange, type HubItem } from './store';

const isCache = (col: string) => col.startsWith('cache:');
const changed = (col: string) => {
  if (!isCache(col)) notifyChange();
  window.dispatchEvent(new CustomEvent('stm:hub', { detail: col }));
};

export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export async function list<T extends object>(col: string): Promise<(T & { id: string })[]> {
  const rows = (await (await getDb()).getAllFromIndex('items', 'col', col)) as HubItem[];
  return rows.map(({ col: _c, ...rest }) => rest as unknown as T & { id: string });
}

export async function get<T extends object>(col: string, id: string): Promise<(T & { id: string }) | null> {
  const row = (await (await getDb()).get('items', [col, id])) as HubItem | undefined;
  if (!row) return null;
  const { col: _c, ...rest } = row;
  return rest as unknown as T & { id: string };
}

export async function put<T extends { id: string }>(col: string, item: T) {
  await (await getDb()).put('items', { ...item, col });
  changed(col);
}

export async function putMany<T extends { id: string }>(col: string, items: T[]) {
  const tx = (await getDb()).transaction('items', 'readwrite');
  for (const i of items) void tx.store.put({ ...i, col });
  await tx.done;
  changed(col);
}

export async function remove(col: string, id: string) {
  await (await getDb()).delete('items', [col, id]);
  changed(col);
}

/** Drops fetched answers (`cache:…`) nobody has asked for in `days` days. Once a week, well after start-up. */
export function tidyCache(col: string, days = 45) {
  const key = lsKey(`tidy.${col}`);
  if (Date.now() - Number(localStorage.getItem(key) ?? 0) < 7 * 86400_000) return;
  window.setTimeout(() => void (async () => {
    const tx = (await getDb()).transaction('items', 'readwrite');
    let c = await tx.store.index('col').openCursor(col);
    while (c) {
      const { at: t } = c.value as { at?: string | number };
      const at = typeof t === 'number' ? t : Date.parse(t ?? '');
      if (Date.now() - at > days * 86400_000) void c.delete();
      c = await c.continue();
    }
    await tx.done;
    localStorage.setItem(key, String(Date.now()));
  })().catch(() => {}), 12_000);
}

/** A collection kept in sync with storage; reloads after any write or restore. */
export function useCollection<T extends object>(col: string) {
  const [rows, setRows] = useState<(T & { id: string })[] | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => void list<T>(col).then((r) => alive && setRows(r));
    load();
    const on = (e: Event) => {
      const d = (e as CustomEvent).detail;
      if (!d || d === col) load();
    };
    window.addEventListener('stm:hub', on);
    return () => { alive = false; window.removeEventListener('stm:hub', on); };
  }, [col]);
  return rows;
}

/** One settings-like record (id "main") with defaults. */
export function useDoc<T extends object>(col: string, defaults: T): [T, (patch: Partial<T>) => void, boolean] {
  const rows = useCollection<T>(col);
  const doc = { ...defaults, ...(rows?.find((r) => r.id === 'main') ?? {}) } as T;
  // Fields saved since this screen last read the doc (and not among its defaults) are kept.
  const save = (patch: Partial<T>) => void get<T>(col, 'main').then((cur) => put(col, { ...(cur ?? {}), ...doc, ...patch, id: 'main' }));
  return [doc, save, rows !== null];
}

/** Text from any public web address, through a reader that allows browser access. See relay.ts. */
export { relayText } from './relay';
