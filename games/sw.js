// Service worker: keeps a copy of the app itself on the device so it opens
// instantly and works without a connection, and the pictures it has shown (card
// images, covers, logos, faces). Your data is not stored here (it lives in
// IndexedDB); searches, scores and news still come from the network.
//
// Every app has its own copy of this file (the build fills in APP, SKIP and SHELL). The app at
// the site root must leave the other apps' folders alone, since they sit inside its scope.
const APP = "games";
const CACHE = `stm-shell-${APP}-v5`;
const PICS = `stm-pics-${APP}-v1`;
const PICS_MAX = 320;
const SKIP = []; // folders under this scope that belong to other apps
const SHELL = ["./assets/mona-sans-BMVx8nn_.woff2","./assets/mona-sans-ext-CQ1tG6In.woff2","./assets/arm-CF4PL2fE.webp","./assets/bag-DfGVgt1l.webp","./assets/battery-C-mEOJ6V.webp","./assets/brush-Dsrl2uFh.webp","./assets/bulb-vK4VDN_h.webp","./assets/cable-BDyDu2f_.webp","./assets/card-DBahvgzz.webp","./assets/chair-BVotZX1C.webp","./assets/console-CeshUplj.webp","./assets/controller-Cfe5kOhE.webp","./assets/charger-CQivsVm7.webp","./assets/desk-D0L8eX12.webp","./assets/download-DWBcmkP_.webp","./assets/drive-Dn6JPgKU.webp","./assets/fan-BkIh1KMI.webp","./assets/frame-CJXTjV4x.webp","./assets/gpu-CPocpxxH.webp","./assets/handheld-D3MgdYLe.webp","./assets/game-DksYn2sW.webp","./assets/headset-ABw9zKWz.webp","./assets/hub-DNSi7A2s.webp","./assets/keyboard-BHXmwWin.webp","./assets/lamp-66KrNwpt.webp","./assets/laptop-D0fKNgHN.webp","./assets/list-Trvrq5q5.webp","./assets/mat-22UelvbS.webp","./assets/mic-UWWyLPCp.webp","./assets/monitor-QYIbInFZ.webp","./assets/mouse-CgOrpBcm.webp","./assets/parcel-BveLse6Y.webp","./assets/pc-DTzQNlUU.webp","./assets/phone-DSVGSGE_.webp","./assets/plant-CXKMxT7S.webp","./assets/router-s-GZOOUj.webp","./assets/shelf-BibvqnEb.webp","./assets/sofa-Cw-p39Tn.webp","./assets/speaker-CXdECPdc.webp","./assets/spray-DrXwJrDa.webp","./assets/star-CGKETvOF.webp","./assets/vr-8w59lglM.webp","./assets/strip-CxZagYkc.webp","./assets/webcam-CGn428Tg.webp","./assets/tool-PArzC9sE.webp","./assets/tv-CKlp9arr.webp","./assets/index-CtiP40_5.css","./assets/index-C4S80pX9.js","./assets/Add-MmBvauaf.js","./assets/Discover-DlNvpkqc.js","./assets/finds-CB3nSWPd.js","./assets/Numbers-jczFWZqG.js","./assets/SteamPage-BIP5qXcT.js","./assets/BackupPage-RX42ZBr9.js","./assets/Help-DG7dwGyT.js"]; // every script and style of this version: a page not opened yet works offline too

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
    if (!/\/assets\/[^/]+\.(js|css)$/.test(req.url) || now.has(req.url)) continue;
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
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
        .then(async (res) => {
          // The server is having a bad moment: the saved copy opens instead, and is never overwritten by an error page.
          if (!res.ok) return (await caches.open(CACHE).then((c) => c.match('./'))) ?? res;
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./', copy));
          return res;
        })
        .catch(() => caches.open(CACHE).then((c) => c.match('./'))),
    );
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
