import { lazy, useState, type ComponentType } from 'react';

/**
 * Pages that arrive after the app has opened (December 2026): `later(() => import('./Meals')…)`
 * keeps a heavy page out of the first download, and boot.tsx fetches them all as soon as the first
 * page is up, so by the time one is opened it is normally there and shows at once. The service
 * worker saves every one of them with the app, so they work offline too.
 */
const waiting: (() => Promise<unknown>)[] = [];
let asked = 0; // pages the owner has opened that are still on their way
export function later<P extends object>(load: () => Promise<ComponentType<P>>): ComponentType<P> {
  let ready: ComponentType<P> | null = null;
  const get = () => load().then((c) => { ready = c; return { default: c }; });
  let failed = 0;
  const ask = () => lazy(() => {
    asked++;
    return get().catch((e) => { failed = Date.now(); throw e; }).finally(() => { window.setTimeout(() => { asked--; }, 0); });
  }) as unknown as ComponentType<P>;
  let Lazy = ask();
  // React keeps a failure for good. It draws the page once more at once, to say so; opened again later, it is asked for anew.
  const page = () => { if (failed && Date.now() - failed > 1000) { failed = 0; Lazy = ask(); } return Lazy; };
  waiting.push(get);
  return function Later(props: P) {
    // Chosen once per visit: changing it on a later render would throw the page's state away.
    const [Page] = useState<ComponentType<P>>(() => ready ?? page());
    return <Page {...props} />;
  };
}

export function loadRest() {
  const next = () => { const f = waiting.shift(); if (f) void f().catch(() => {}).then(next); };
  window.setTimeout(next, 1200);
}

/**
 * After an update, a page still open may ask for a file that is gone: load the new version, once. Without a connection
 * nothing is gone, only out of reach; and for a page fetched ahead, which nobody waits for, it is asked first whether
 * this version is still on the server: a reload would throw away what is on the screen.
 */
export function initStale() {
  const main = document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.src;
  const gone = () => (main ? fetch(main, { method: 'HEAD', cache: 'no-store' }).then((r) => r.status === 404, () => false) : Promise.resolve(false)); // HEAD passes by the service worker
  window.addEventListener('vite:preloadError', () => {
    if (!navigator.onLine) return;
    const load = () => {
      const k = 'stm.reloaded';
      if (Date.now() - Number(sessionStorage.getItem(k) ?? 0) < 60_000) return;
      sessionStorage.setItem(k, String(Date.now()));
      location.reload();
    };
    if (asked > 0) load(); else void gone().then((yes) => yes && load());
  });
}
