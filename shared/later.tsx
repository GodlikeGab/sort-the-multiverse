import { lazy, useState, type ComponentType } from 'react';

/**
 * Pages that arrive after the app has opened (December 2026): `later(() => import('./Meals')…)`
 * keeps a heavy page out of the first download, and boot.tsx fetches them all as soon as the first
 * page is up, so by the time one is opened it is normally there and shows at once. The service
 * worker saves every one of them with the app, so they work offline too.
 */
const waiting: (() => Promise<unknown>)[] = [];
export function later<P extends object>(load: () => Promise<ComponentType<P>>): ComponentType<P> {
  let ready: ComponentType<P> | null = null;
  const get = () => load().then((c) => { ready = c; return { default: c }; });
  const Lazy = lazy(get) as unknown as ComponentType<P>;
  waiting.push(get);
  return function Later(props: P) {
    // Chosen once per visit: changing it on a later render would throw the page's state away.
    const [Page] = useState<ComponentType<P>>(() => ready ?? Lazy);
    return <Page {...props} />;
  };
}

export function loadRest() {
  const next = () => { const f = waiting.shift(); if (f) void f().catch(() => {}).then(next); };
  window.setTimeout(next, 1200);
}

/** After an update, a page still open may ask for a file that is gone: load the new version, once. */
export function initStale() {
  window.addEventListener('vite:preloadError', () => {
    const k = 'stm.reloaded';
    if (Date.now() - Number(sessionStorage.getItem(k) ?? 0) < 60_000) return;
    sessionStorage.setItem(k, String(Date.now()));
    location.reload();
  });
}
