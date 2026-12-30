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
import { getDb, notifyChange, steady, type HubItem } from './store';

const isCache = (col: string) => col.startsWith('cache:');
const changed = (col: string) => {
  if (!isCache(col)) notifyChange();
  window.dispatchEvent(new CustomEvent('stm:hub', { detail: col }));
};

/** A fetched answer that cannot be kept is simply fetched again; the owner's own data says so (steady). */
const write = <T,>(col: string, work: () => Promise<T>) => (isCache(col) ? work().catch(() => undefined) : steady(work));

export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export async function list<T extends object>(col: string): Promise<(T & { id: string })[]> {
  const rows = (await steady(async () => (await getDb()).getAllFromIndex('items', 'col', col))) as HubItem[];
  return rows.map(({ col: _c, ...rest }) => rest as unknown as T & { id: string });
}

export async function get<T extends object>(col: string, id: string): Promise<(T & { id: string }) | null> {
  const row = (await steady(async () => (await getDb()).get('items', [col, id]))) as HubItem | undefined;
  if (!row) return null;
  const { col: _c, ...rest } = row;
  return rest as unknown as T & { id: string };
}

export async function put<T extends { id: string }>(col: string, item: T) {
  await write(col, async () => (await getDb()).put('items', { ...item, col }));
  changed(col);
}

/**
 * Changes one record as it stands in storage, in one go. For lists that grow tap by tap: two quick
 * taps read from the screen would each write what they knew, and the first would be lost. Nothing is
 * written when `to` gives null (the record is gone and should stay gone).
 */
export async function change<T extends { id: string }>(col: string, id: string, to: (now: T | null) => T | null) {
  const next = await write(col, async () => {
    const tx = (await getDb()).transaction('items', 'readwrite');
    const row = (await tx.store.get([col, id])) as HubItem | undefined;
    const { col: _c, ...now } = row ?? { col };
    const then = to(row ? (now as unknown as T) : null);
    if (then) await tx.store.put({ ...then, col });
    await tx.done;
    return then;
  });
  if (next) changed(col);
}

export async function putMany<T extends { id: string }>(col: string, items: T[]) {
  await write(col, async () => {
    const tx = (await getDb()).transaction('items', 'readwrite');
    for (const i of items) void tx.store.put({ ...i, col });
    await tx.done;
  });
  changed(col);
}

export async function remove(col: string, id: string) {
  await write(col, async () => (await getDb()).delete('items', [col, id]));
  changed(col);
}

/** Drops fetched answers (`cache:…`) nobody has asked for in `days` days, and after three the ones whose name says that they are of a day (`brief`). Once a week, well after start-up. */
export function tidyCache(col: string, days = 45, brief?: RegExp) {
  const key = lsKey(`tidy.${col}`);
  if (Date.now() - Number(localStorage.getItem(key) ?? 0) < 7 * 86400_000) return;
  window.setTimeout(() => void (async () => {
    const tx = (await getDb()).transaction('items', 'readwrite');
    let c = await tx.store.index('col').openCursor(col);
    while (c) {
      const { at: t } = c.value as { at?: string | number };
      const at = typeof t === 'number' ? t : Date.parse(t ?? '');
      if (Date.now() - at > (brief?.test(String((c.value as { id?: unknown }).id)) ? Math.min(3, days) : days) * 86400_000) void c.delete();
      c = await c.continue();
    }
    await tx.done;
    localStorage.setItem(key, String(Date.now()));
  })().catch(() => {}), 12_000);
}

/** What a collection held when it was last read, until something changes in it: a page shown again begins with it instead of nothing. */
const held = new Map<string, unknown>();
// A reading that was under way while its collection changed is not kept: `turnOf` says whether it did.
const turns = new Map<string, number>();
let restores = 0;
const turnOf = (col: string) => restores + (turns.get(col) ?? 0);
globalThis.window?.addEventListener('stm:hub', (e) => {
  const col = (e as CustomEvent<string | undefined>).detail;
  if (col) { turns.set(col, (turns.get(col) ?? 0) + 1); held.delete(col); } else { restores++; held.clear(); }
});

/** A collection kept in sync with storage; reloads after any write or restore. */
export function useCollection<T extends object>(col: string) {
  type Rows = (T & { id: string })[];
  const [rows, setRows] = useState<Rows | null>(() => (held.get(col) as Rows | undefined) ?? null);
  useEffect(() => {
    let alive = true;
    // A phone that has just woken up may answer late: ask again before giving up.
    const load = (again = 3) => { const t = turnOf(col); void list<T>(col).then((r) => { if (t === turnOf(col)) held.set(col, r); if (alive) setRows(r); }, () => { if (alive && again) window.setTimeout(() => load(again - 1), 1500); }); };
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
export function useDoc<T extends object>(col: string, defaults: T): [T, (patch: Partial<T> | ((now: T) => Partial<T>)) => void, boolean] {
  const rows = useCollection<T>(col);
  const doc = { ...defaults, ...(rows?.find((r) => r.id === 'main') ?? {}) } as T;
  // Only what changes is written over what is stored: a field saved a moment ago elsewhere stays. A list that grows tap by tap is
  // changed by a function of what is stored: made from what is on the page, the second of two quick taps would lose the first.
  const save = (patch: Partial<T> | ((now: T) => Partial<T>)) => void change<T & { id: string }>(col, 'main', (now) => {
    const was = { ...defaults, ...(now ?? {}) } as T;
    return { ...was, ...(typeof patch === 'function' ? patch(was) : patch), id: 'main' };
  });
  return [doc, save, rows !== null];
}
