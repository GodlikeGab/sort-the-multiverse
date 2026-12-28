// Service worker: keeps a copy of the app itself on the device so it opens
// instantly and works without a connection, and the pictures it has shown (card
// images, covers, logos, faces). Your data is not stored here (it lives in
// IndexedDB); searches, scores and news still come from the network.
//
// Every app has its own copy of this file (the build fills in APP, SKIP and SHELL). The app at
// the site root must leave the other apps' folders alone, since they sit inside its scope.
const APP = "games";
const CACHE = `stm-shell-${APP}-v6`;
const PICS = `stm-pics-${APP}-v1`;
const PICS_MAX = 320;
const SKIP = []; // folders under this scope that belong to other apps
const SHELL = ["./assets/almendra-DadPt8-H.woff2","./assets/mona-sans-BMVx8nn_.woff2","./assets/sign-DSvVcIJ1.webp","./assets/ledge-COyHHGc6.webp","./assets/cabinet-BuO7PXQH.webp","./assets/beam-BOWcQZ4-.webp","./assets/paper-6mtkZrjF.webp","./assets/board-BIHJGpFS.webp","./assets/mona-sans-ext-CQ1tG6In.woff2","./assets/lair-DOA-uPKC.webp","./assets/bar-C21Ujss5.webp","./assets/cellar-BvmPK9bZ.webp","./assets/door-X-jkraNh.webp","./assets/hall-B8x62e_B.webp","./assets/hearth-Ce55TcCv.webp","./assets/hearth-low-D-NKbjkA.webp","./assets/arm-DusIiLZR.webp","./assets/bag-BQUGpG9I.webp","./assets/brush-BxZRdQ_f.webp","./assets/bulb-C7n9cDf2.webp","./assets/cable-Cz9naLiU.webp","./assets/battery-4jG1-Zjm.webp","./assets/card-BKCO3_B7.webp","./assets/chair-D6jC0aG0.webp","./assets/charger-CqO1ZpO4.webp","./assets/console-CCw8_CYY.webp","./assets/controller-CILd2p5U.webp","./assets/desk-CEOFAk-z.webp","./assets/download-A65N0Q9k.webp","./assets/drive-CU-dLs0h.webp","./assets/fan-CNnKtRib.webp","./assets/frame-BYest3m8.webp","./assets/gpu-Brp7WU2j.webp","./assets/game-DYxCNTvy.webp","./assets/handheld-8kD5D4Gf.webp","./assets/headset-BalkC7bW.webp","./assets/hub-C1Q1J2Wq.webp","./assets/keyboard-DX1LZILu.webp","./assets/lamp-BeX800Jv.webp","./assets/laptop-B20N_U2Z.webp","./assets/list-CNQTX9NO.webp","./assets/mat-DBMTHsNc.webp","./assets/mic-CDbP15dQ.webp","./assets/monitor-Dg5nWKTL.webp","./assets/mouse-DA8gysz7.webp","./assets/parcel-BKV8qa2-.webp","./assets/pc-Calo9Uge.webp","./assets/shelf-Dk41fIDq.webp","./assets/sofa-DDcHji-Z.webp","./assets/speaker-CU_EWNEB.webp","./assets/spray-Be0Ws4Zb.webp","./assets/star-B7xSOYih.webp","./assets/strip-B7tTjiQz.webp","./assets/tool-C6xkqGlY.webp","./assets/tv-ByDIFXJb.webp","./assets/vr-BJmuaY6L.webp","./assets/webcam-B4Ezc10h.webp","./assets/router-DrrKr_Kr.webp","./assets/plant-CSov6gtM.webp","./assets/phone-ID3nVLxz.webp","./assets/index-C5Ax0jv9.css","./assets/index-CUWju2Zj.js","./assets/Add-el_Cg_LX.js","./assets/SteamPage-Bnhr0AIz.js","./assets/BackupPage-BjXcnQQa.js","./assets/Help-CGRotdFs.js"]; // every script and style of this version: a page not opened yet works offline too

const scopePath = new URL(self.registration.scope).pathname;
const mine = (url) => !SKIP.some((d) => url.pathname.startsWith(scopePath + d + '/') || url.pathname === scopePath + d);

// 'reload': straight from the server. Without it the browser's own older copy could be saved here for good
// (the Magic app kept showing the old hub logo that way, December 2026).
async function fill() {
  const c = await caches.open(CACHE);
  await c.addAll(['./', './favicon.png', './manifest.webmanifest'].map((u) => new Request(u, { cache: 'reload' })));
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
    caches.match(req, { ignoreVary: true }).then(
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
