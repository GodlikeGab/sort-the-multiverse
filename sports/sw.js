// Service worker: keeps a copy of the app itself on the device so it opens
// instantly and works without a connection, and the pictures it has shown (card
// images, covers, logos, faces). Your data is not stored here (it lives in
// IndexedDB); searches, scores and news still come from the network.
//
// Every app has its own copy of this file (the build fills in APP, SKIP and SHELL). The app at
// the site root must leave the other apps' folders alone, since they sit inside its scope.
const APP = "sports";
const CACHE = `stm-shell-${APP}-v5`;
const PICS = `stm-pics-${APP}-v1`;
const PICS_MAX = 320;
const PATIENCE = 2500; // how long an app that opens waits for a newer version of itself
const SKIP = []; // folders under this scope that belong to other apps
const SHELL = ["./assets/mona-sans-BMVx8nn_.woff2","./assets/mark-D0ctLh1a.webp","./assets/steel-Cm_3xiCK.webp","./assets/concrete-gakZk4wL.webp","./assets/bright-DKizmc4i.webp","./assets/screen-BlBCPhXP.webp","./assets/beam-BS9lkVbl.webp","./assets/board-CLsVPDhJ.webp","./assets/board-nfl-DYgK_tGj.webp","./assets/nhl-TO-7FJlh.webp","./assets/nhl-crowd-DjcpJtbg.webp","./assets/nhl-goals-B8cPoJyW.webp","./assets/nfl-BEjnUywQ.webp","./assets/nfl-goals-BSa7QUqG.webp","./assets/nfl-crowd-BKxw7LFg.webp","./assets/nba-Dn1f4t52.webp","./assets/nba-goals-rKI-_G5u.webp","./assets/nhl-far-PT6CHs7q.webp","./assets/nhl-far-crowd-Byro52YQ.webp","./assets/nba-far-crowd-BoTl39a8.webp","./assets/nfl-far-D2z7zv5l.webp","./assets/nba-far-9iDtfOuK.webp","./assets/nfl-far-crowd-CnwZ6TMb.webp","./assets/mics-CtBLnZU2.webp","./assets/nhl-room-nHR2XYh0.webp","./assets/nhl-jersey-Cp2qH_nM.webp","./assets/nhl-gear-Pq9QZPaR.webp","./assets/nba-crowd-D3-VCaOn.webp","./assets/nfl-jersey-Xy2j2AAJ.webp","./assets/nba-room-CvOyVOCy.webp","./assets/nba-jersey-CzJmQFzL.webp","./assets/nfl-gear-Z4jb1U1v.webp","./assets/nba-gear-Dodq65mk.webp","./assets/nfl-room-Iv-e6Ezw.webp","./assets/podium-B13_78oZ.webp","./assets/stock-BAy2yqGD.webp","./assets/playbook-Don6bmhB.webp","./assets/chalk-Bt0K-IcA.webp","./assets/mona-sans-ext-CQ1tG6In.woff2","./assets/index-9kaklKF5.css","./assets/index-lAOt1t1f.js","./assets/BackupPage-CcLC0jFZ.js","./assets/Bets-C4jS2Qs7.js","./assets/market-BVUGbsF_.js","./assets/Stats-rDjIH7qY.js","./assets/Help-BPiDOJqB.js"]; // every script and style of this version: a page not opened yet works offline too

const scopePath = new URL(self.registration.scope).pathname;
const mine = (url) => !SKIP.some((d) => url.pathname.startsWith(scopePath + d + '/') || url.pathname === scopePath + d);

// 'reload': straight from the server. Without it the browser's own older copy could be saved here for good
// (the Magic app kept showing the old hub logo that way, December 2026).
async function fill() {
  const c = await caches.open(CACHE);
  await c.addAll(['./', './favicon.svg', './manifest.webmanifest'].map((u) => new Request(u, { cache: 'reload' })));
  // Their names change with their contents, so a saved one is always right. One that fails is fetched when needed.
  await Promise.allSettled(SHELL.map(async (u) => { if (!(await c.match(u))) await c.add(u); }));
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

/** Files of older versions go after two weeks (a page still open may be using the last one). */
async function tidy() {
  if (!SHELL.length) return;
  const c = await caches.open(CACHE);
  const now = new Set(SHELL.map((u) => new URL(u, self.registration.scope).href));
  for (const req of await c.keys()) {
    if (!/\/assets\/[^/]+\.(js|css|webp|woff2)$/.test(req.url) || now.has(req.url)) continue;
    const res = await c.match(req);
    if (Date.now() - Date.parse(res?.headers.get('date') ?? 0) > 14 * 86400_000) await c.delete(req);
  }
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
  if (req.mode === 'navigate') {
    const saved = () => caches.open(CACHE).then((c) => c.match('./'));
    const newest = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(async (res) => {
      // The server is having a bad moment: the saved copy opens instead, and is never overwritten by an error page.
      if (!res.ok) return (await saved()) ?? res;
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then((c) => c.put('./', copy)));
      return res;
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
