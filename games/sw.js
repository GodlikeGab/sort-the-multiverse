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
const SHELL = ["./assets/mona-sans-BMVx8nn_.woff2","./assets/mona-sans-ext-CQ1tG6In.woff2","./assets/arm-CF4PL2fE.webp","./assets/bag-DfGVgt1l.webp","./assets/battery-C-mEOJ6V.webp","./assets/brush-Dsrl2uFh.webp","./assets/bulb-vK4VDN_h.webp","./assets/cable-BDyDu2f_.webp","./assets/card-DBahvgzz.webp","./assets/chair-BVotZX1C.webp","./assets/charger-CQivsVm7.webp","./assets/console-CeshUplj.webp","./assets/controller-Cfe5kOhE.webp","./assets/download-DWBcmkP_.webp","./assets/fan-BkIh1KMI.webp","./assets/drive-Dn6JPgKU.webp","./assets/game-DksYn2sW.webp","./assets/frame-CJXTjV4x.webp","./assets/gpu-CPocpxxH.webp","./assets/desk-D0L8eX12.webp","./assets/handheld-D3MgdYLe.webp","./assets/headset-ABw9zKWz.webp","./assets/hub-DNSi7A2s.webp","./assets/keyboard-BHXmwWin.webp","./assets/lamp-66KrNwpt.webp","./assets/laptop-D0fKNgHN.webp","./assets/list-Trvrq5q5.webp","./assets/mat-22UelvbS.webp","./assets/mic-UWWyLPCp.webp","./assets/monitor-QYIbInFZ.webp","./assets/mouse-CgOrpBcm.webp","./assets/parcel-BveLse6Y.webp","./assets/pc-DTzQNlUU.webp","./assets/phone-DSVGSGE_.webp","./assets/plant-CXKMxT7S.webp","./assets/router-s-GZOOUj.webp","./assets/shelf-BibvqnEb.webp","./assets/sofa-Cw-p39Tn.webp","./assets/speaker-CXdECPdc.webp","./assets/spray-DrXwJrDa.webp","./assets/star-CGKETvOF.webp","./assets/strip-CxZagYkc.webp","./assets/webcam-CGn428Tg.webp","./assets/tv-CKlp9arr.webp","./assets/tool-PArzC9sE.webp","./assets/vr-8w59lglM.webp","./assets/index-CxDve9xT.css","./assets/index-MQE4L0pp.js","./assets/Add-sUPwqsOo.js","./assets/SteamPage-CPY8hSK7.js","./assets/BackupPage-CLeUDHVC.js","./assets/Help-BZWvS8wA.js"]; // every script, style, font and picture of this version (vite.config.ts): a page not opened yet works offline too

const scopePath = new URL(self.registration.scope).pathname;
const mine = (url) => !SKIP.some((d) => url.pathname.startsWith(scopePath + d + '/') || url.pathname === scopePath + d);

// The page and what it cannot start without belong together: a page is saved only once every script and style it names
// is here. One saved on its own, on a line that broke off after it, would open black, and without a connection too.
const PATIENCE = 2500, KEEP = 14 * 86400_000;
const abs = (u) => new URL(u, self.registration.scope).href;
const needs = (html) => [...new Set(html.match(/\.\/assets\/[^"'\s>]+\.(?:js|css)/g) ?? [])];
const saved = () => caches.open(CACHE).then((c) => c.match('./'));
/** Saves a page with all it needs; throws when that cannot be had. `anew`: also what is here already is fetched again. */
async function keep(res, anew = false) {
  const c = await caches.open(CACHE), page = res.clone(), list = needs(await res.text());
  if (!page.ok || !list.length) throw new Error('That is not the app.');
  let full = false; // a phone too full to save it still gets the newest page, from the network
  await Promise.all(list.map(async (u) => {
    if (!anew && (await c.match(u, { ignoreVary: true }))) return;
    const file = await fetch(u, anew ? { cache: 'reload' } : {});
    if (!file.ok) throw new Error(`${u}: ${file.status}`);
    const copy = file.clone();
    await file.arrayBuffer(); // whole, or it throws here
    await c.put(u, copy).catch(() => { full = true; });
  }));
  if (!full) await c.put('./', page).catch(() => {});
}

// 'reload': straight from the server. Without it the browser's own older copy could be saved here for good
// (the Magic app kept showing the old hub logo that way, December 2026).
async function fill() {
  const c = await caches.open(CACHE);
  await c.addAll(['./favicon.png', './manifest.webmanifest'].map((u) => new Request(u, { cache: 'reload' })));
  // Their names change with their contents, so a saved one is always right. One that fails is fetched when needed.
  await Promise.allSettled(SHELL.map(async (u) => { if (!(await c.match(u))) await c.add(u); }));
  await keep(await fetch('./', { cache: 'reload' }));
}
self.addEventListener('install', (e) => {
  e.waitUntil(fill());
  self.skipWaiting();
});
// "Get the newest version" (BackupPage.tsx): the page and what it starts with are fetched anew, and it hears whether they came; then the rest.
self.addEventListener('message', (e) => {
  if (e.data !== 'fill') return;
  e.waitUntil(fetch('./', { cache: 'reload' }).then((res) => keep(res, true)).then(() => true, () => false)
    .then((ok) => { e.ports[0]?.postMessage(ok); return ok && fill(); }).catch(() => {}));
});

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

/**
 * Files of older versions go two weeks after a newer one took their place (a page still open may be using them).
 * Not after they were fetched: one version may be the newest for months. When that was is kept in `replaced.json`.
 */
async function tidy() {
  if (!SHELL.length) return;
  const c = await caches.open(CACHE), left = {};
  const page = await c.match('./'), now = new Set([...SHELL, ...(page ? needs(await page.text()) : [])].map(abs));
  const since = await c.match('./replaced.json').then((r) => r?.json()).catch(() => null) ?? {};
  for (const req of await c.keys()) {
    if (!/\/assets\/[^/]+\.(js|css|woff2|webp)$/.test(req.url) || now.has(req.url)) continue;
    const at = since[req.url] ?? Date.now();
    if (Date.now() - at > KEEP) await c.delete(req); else left[req.url] = at;
  }
  await c.put('./replaced.json', new Response(JSON.stringify(left)));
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
  // A newer one is shown once all it needs is here, too (keep). A line that hangs (one bar, a lift) neither answers
  // nor fails: after a moment the saved copy opens, and what still arrives is kept for the next time.
  if (req.mode === 'navigate') {
    // Something else at this site (a picture, a wrong address) is not the app and never takes its place.
    if (url.pathname !== scopePath && url.pathname !== `${scopePath}index.html`) {
      e.respondWith(fetch(req).catch(async () => (await saved()) ?? Response.error()));
      return;
    }
    const newest = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(async (res) => {
      const old = await saved();
      if (!old) { if (res.ok) e.waitUntil(keep(res.clone()).catch(() => {})); return res; } // nothing to fall back on
      if (!res.ok) return old; // the server is having a bad moment
      await keep(res.clone());
      return res;
    });
    const late = new Promise((ok) => setTimeout(ok, PATIENCE)).then(saved).then((hit) => hit ?? newest);
    e.waitUntil(newest.catch(() => {}));
    e.respondWith(Promise.race([newest, late]).catch(async () => (await saved()) ?? Response.error()));
    return;
  }

  // Scripts and styles: file names change with every build, so cached copies are always right.
  // Icons keep their names: bump CACHE when one changes.
  e.respondWith(
    caches.match(req, { ignoreVary: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && !url.search) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
