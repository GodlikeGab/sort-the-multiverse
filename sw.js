// Service worker: keeps a copy of the app itself on the device so it opens
// instantly and works without a connection, and the pictures it has shown (card
// images, covers, logos, faces). Your data is not stored here (it lives in
// IndexedDB); searches, scores and news still come from the network.
//
// Every app has its own copy of this file (the build fills in APP, SKIP and SHELL). The app at
// the site root must leave the other apps' folders alone, since they sit inside its scope.
const APP = "magic";
const CACHE = `stm-shell-${APP}-v5`;
const PICS = `stm-pics-${APP}-v1`;
const PICS_MAX = 320;
const PATIENCE = 2500; // how long an app that opens waits for a newer version of itself
const SKIP = ["games","sports","health","organization","play"]; // folders under this scope that belong to other apps
const SHELL = ["./assets/newsreader-D-_RqNeI.woff2","./assets/mona-sans-BMVx8nn_.woff2","./assets/stud-ChTNjcrr.webp","./assets/tile-BQmXLHH3.webp","./assets/bright-D-WLG_2u.webp","./assets/beam-BUzTZFHh.webp","./assets/flow-BT6O0YnL.webp","./assets/back-BMEBqiQ6.webp","./assets/stud-bright-Q-SEPAFG.webp","./assets/mold-CIa_zdWa.webp","./assets/signs-CmgeCX9c.webp","./assets/basin-DmJrojbF.webp","./assets/rim-Crt5PaO4.webp","./assets/rim-bright-By1iIu3V.webp","./assets/rim-hot-C_K-R8c3.webp","./assets/well-zyxeedpy.webp","./assets/mona-sans-ext-CQ1tG6In.woff2","./assets/card-BUP7Kkbq.webp","./assets/basin-map-CozRUf5D.webp","./assets/card-map-CPQDyHsx.webp","./assets/mold-map-DBEr6bgE.webp","./assets/flames-CS04mjad.webp","./assets/chest-W9jYHf4_.webp","./assets/index-D55ola78.css","./assets/index-CWLeruS1.js","./assets/Cards-DpL_XOiM.js","./assets/Revealed-MZGFgH_V.js","./assets/MagicNews-Dggzmy4f.js","./assets/Search-pEZItsr-.js","./assets/Found-B8F9y61k.js","./assets/NewProject-B_ufqWvx.js","./assets/SearchBuilder-BbrhUT38.js","./assets/search-7HaYlveo.js","./assets/Collection-CqqO5q4R.js","./assets/AddCards-BtPlCsCY.js","./assets/OwnedSheet-DZ_ZNTYM.js","./assets/BringCards-CPPHr7bd.js","./assets/NewDeck-BUxKxjNV.js","./assets/CommanderPicker-EO7FgLkM.js","./assets/decklist-BnCV3CwD.js","./assets/DeckPage-DQarujmk.js","./assets/Copy-CnQImEki.js","./assets/DeckAdd-D0Ktjxbc.js","./assets/Blueprint-BR8Io3q8.js","./assets/Apprentice-DDgHcsw2.js","./assets/PrintingsPage-BT4PzTTi.js","./assets/ProjectPage-DCEblfcf.js","./assets/Themes-CtE2LbpJ.js","./assets/DeckCards-CsAjxrpV.js","./assets/prices-BSk9_AFH.js","./assets/HelpPage-CwcPh793.js","./assets/precons-GEehJe07.js","./assets/sidedecks-B1ZDsoyT.js","./assets/wizards-ByplvIYZ.js"]; // every script and style of this version: a page not opened yet works offline too

const scopePath = new URL(self.registration.scope).pathname;
const mine = (url) => !SKIP.some((d) => url.pathname.startsWith(scopePath + d + '/') || url.pathname === scopePath + d);

/**
 * The page is kept only once every script and style it names is here. Kept without them (an update on a slow line, the app closed too
 * soon) it would open black where there is no connection, with the whole older version still on the phone.
 */
async function keep(res) {
  const c = await caches.open(CACHE), html = await res.clone().text();
  const files = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map((m) => new URL(m[1], self.registration.scope).href);
  await Promise.all(files.map(async (u) => { if (!(await c.match(u))) await c.add(u); })); // one that cannot be had: the older page stays
  await c.put('./', res);
}
// 'reload': straight from the server. Without it the browser's own older copy could be saved here for good
// (the Magic app kept showing the old hub logo that way, December 2026).
async function fill() {
  const c = await caches.open(CACHE), anew = (u) => new Request(u, { cache: 'reload' });
  await c.addAll(['./favicon.svg', './manifest.webmanifest'].map(anew));
  // Their names change with their contents, so a saved one is always right. One that fails is fetched when needed.
  await Promise.allSettled(SHELL.map(async (u) => { if (!(await c.match(u))) await c.add(u); }));
  const page = await fetch(anew('./'));
  if (!page.ok) throw new TypeError('The page cannot be had');
  await keep(page);
}
self.addEventListener('install', (e) => {
  e.waitUntil(fill());
  self.skipWaiting();
});
// "Get the newest version" (BackupPage.tsx) has thrown the saved files away: keep them again.
self.addEventListener('message', (e) => { if (e.data === 'fill') e.waitUntil(fill().catch(() => {})); });

self.addEventListener('activate', (e) => {
  // Only this app's older caches go (the old single app's were named "stm-shell-v1/v2").
  const own = (k) => k !== CACHE && (k.startsWith(`stm-shell-${APP}-`) || (SKIP.length > 0 && /^stm-shell-v\d+$/.test(k)));
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter(own).map((k) => caches.delete(k))))
      .then(tidy)
      .then(() => self.clients.claim()),
  );
});

/** Files of older versions go two weeks after they were replaced (a page still open may be using them, however long ago they came). */
const GONE = './replaced.json';
async function tidy() {
  if (!SHELL.length) return;
  const c = await caches.open(CACHE), next = {};
  const now = new Set(SHELL.map((u) => new URL(u, self.registration.scope).href));
  const since = (await c.match(GONE).then((r) => r?.json()).catch(() => null)) ?? {};
  for (const req of await c.keys()) {
    if (!/\/assets\/[^/]+\.(js|css|webp|woff2)$/.test(req.url) || now.has(req.url)) continue;
    const at = since[req.url] ?? Date.now();
    if (Date.now() - at > 14 * 86400_000) await c.delete(req); else next[req.url] = at;
  }
  await c.put(GONE, new Response(JSON.stringify(next)));
}

// ---------- pictures from other sites: shown from the phone once seen, the oldest dropped first ----------
const closed = new Set(); // sites that do not let the app keep a copy
let added = 0;
async function picture(req) {
  const c = await caches.open(PICS);
  const hit = await c.match(req.url);
  if (hit) return hit;
  const host = new URL(req.url).host;
  if (closed.has(host)) return fetch(req);
  let res;
  try {
    res = await fetch(req.url, { mode: 'cors', credentials: 'omit' });
  } catch {
    if (self.navigator.onLine) closed.add(host);
    return fetch(req);
  }
  if (res.ok) {
    await c.put(req.url, res.clone()).catch(() => {}); // storage full: the picture still shows
    if (++added % 20 === 1) {
      const all = await c.keys();
      for (const old of all.slice(0, Math.max(0, all.length - PICS_MAX))) await c.delete(old);
    }
  }
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (url.origin !== self.location.origin) {
    // Scryfall, ESPN and the rest: straight to the network, except their pictures.
    if (req.destination === 'image' && url.protocol === 'https:' && !url.searchParams.has('card')) e.respondWith(picture(req).catch(() => fetch(req)));
    return;
  }
  if (!mine(url)) return; // another app's folder: its own service worker (or the network) answers

  // The page itself: newest version when online, saved copy when offline.
  // "no-cache" asks the server every time, so an update shows on the next open
  // instead of up to 10 minutes later (GitHub Pages lets browsers reuse the page that long).
  // On a line that hangs (one bar, a lift) nothing answers and nothing fails for a minute, and the screen
  // stayed black that long: after PATIENCE the saved copy opens, and the newest is kept for the next time.
  // A newer version is shown once it is here whole: its page alone, on a line that then breaks, is a black screen too.
  if (req.mode === 'navigate') {
    if (url.pathname !== scopePath && url.pathname !== `${scopePath}index.html`) return; // a file of the folder opened by its address is not the app
    const saved = () => caches.open(CACHE).then((c) => c.match('./'));
    const newest = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(async (res) => {
      const old = await saved();
      // The server is having a bad moment: the saved copy opens instead, and is never overwritten by an error page.
      if (!res.ok) return old ?? res;
      if (!old) { e.waitUntil(keep(res.clone()).catch(() => {})); return res; }
      return keep(res.clone()).then(() => res, () => old);
    });
    const late = new Promise((ok) => setTimeout(ok, PATIENCE)).then(saved).then((hit) => hit ?? newest);
    e.waitUntil(newest.catch(() => {}));
    e.respondWith(Promise.race([newest, late]).catch(saved));
    return;
  }

  // Scripts and styles: file names change with every build, so cached copies are always right.
  // Icons keep their names: bump CACHE when one changes.
  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
