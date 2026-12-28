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
const SHELL = ["./assets/almendra-DadPt8-H.woff2","./assets/mona-sans-BMVx8nn_.woff2","./assets/sign-DSvVcIJ1.webp","./assets/paper-6mtkZrjF.webp","./assets/ledge-COyHHGc6.webp","./assets/chalk-case-UWu3UKiu.webp","./assets/cabinet-WbJne9fE.webp","./assets/chalk-small-Cd0EPOaU.webp","./assets/beam-BOWcQZ4-.webp","./assets/bar-C21Ujss5.webp","./assets/board-BwWKVNWQ.webp","./assets/strongbox-BhjZJsqT.webp","./assets/seal-C_ZLXuxk.webp","./assets/mona-sans-ext-CQ1tG6In.woff2","./assets/door-D8epEmwo.webp","./assets/door-day-yzHh_TRd.webp","./assets/hall-B8x62e_B.webp","./assets/cellar-DnlnhrwD.webp","./assets/hearth-low-D-NKbjkA.webp","./assets/kettle-BVtwTiYu.webp","./assets/ledger-BzPA9COz.webp","./assets/hearth-Ce55TcCv.webp","./assets/arm-DusIiLZR.webp","./assets/bag-BQUGpG9I.webp","./assets/battery-4jG1-Zjm.webp","./assets/brush-BxZRdQ_f.webp","./assets/bulb-C7n9cDf2.webp","./assets/cable-Cz9naLiU.webp","./assets/card-BKCO3_B7.webp","./assets/chair-D6jC0aG0.webp","./assets/charger-CqO1ZpO4.webp","./assets/controller-CILd2p5U.webp","./assets/desk-CEOFAk-z.webp","./assets/console-CCw8_CYY.webp","./assets/download-A65N0Q9k.webp","./assets/fan-CNnKtRib.webp","./assets/frame-BYest3m8.webp","./assets/drive-CU-dLs0h.webp","./assets/gpu-Brp7WU2j.webp","./assets/handheld-8kD5D4Gf.webp","./assets/headset-BalkC7bW.webp","./assets/hub-C1Q1J2Wq.webp","./assets/keyboard-DX1LZILu.webp","./assets/game-DYxCNTvy.webp","./assets/lamp-BeX800Jv.webp","./assets/laptop-B20N_U2Z.webp","./assets/list-CNQTX9NO.webp","./assets/mat-DBMTHsNc.webp","./assets/mic-CDbP15dQ.webp","./assets/monitor-Dg5nWKTL.webp","./assets/parcel-BKV8qa2-.webp","./assets/pc-Calo9Uge.webp","./assets/mouse-DA8gysz7.webp","./assets/plant-CSov6gtM.webp","./assets/phone-ID3nVLxz.webp","./assets/router-DrrKr_Kr.webp","./assets/shelf-Dk41fIDq.webp","./assets/sofa-DDcHji-Z.webp","./assets/speaker-CU_EWNEB.webp","./assets/spray-Be0Ws4Zb.webp","./assets/star-B7xSOYih.webp","./assets/strip-B7tTjiQz.webp","./assets/tool-C6xkqGlY.webp","./assets/tv-ByDIFXJb.webp","./assets/vr-BJmuaY6L.webp","./assets/webcam-B4Ezc10h.webp","./assets/cat-awake-B8THWYO_.webp","./assets/cat-cat-B8wj87Xa.webp","./assets/floor-bag-plan-E5QDySDK.webp","./assets/floor-bag-CehqvT8v.webp","./assets/floor-chair-plan-cdve87JY.webp","./assets/floor-chair-BR1Drsbg.webp","./assets/floor-parcel-plan-B6xYtrSk.webp","./assets/floor-parcel-CORdozSy.webp","./assets/floor-sofa-plan-CcvFku1C.webp","./assets/floor-sofa-CtX_VBV2.webp","./assets/high-shelf-plan-DhuERZDs.webp","./assets/high-shelf-yAmrVx05.webp","./assets/keys-keyboard-plan-bnA7-h0M.webp","./assets/keys-keyboard-3IewiUHp.webp","./assets/keys-laptop-plan-hrFl9Xz_.webp","./assets/keys-laptop-B-8FHOcW.webp","./assets/keys-mat-plan-B9QaW6Jv.webp","./assets/keys-mat-DIC9XdPi.webp","./assets/left-bulb-light-Di1pCmBO.webp","./assets/left-bulb-plan-CxPjhY2p.webp","./assets/left-lamp-light-qO3RyI-x.webp","./assets/left-lamp-plan-CJdayIuC.webp","./assets/left-lamp-BQgBy081.webp","./assets/left-mic-plan-BOEA_15o.webp","./assets/left-bulb-DYDL9kp_.webp","./assets/left-mic-Da-j3v1q.webp","./assets/left-plant-DxIQ2zwd.webp","./assets/left-router-plan-C9CktyYs.webp","./assets/left-router-87gdLc9Q.webp","./assets/left-plant-plan-KyI32rlp.webp","./assets/left-speaker--hLM0X80.webp","./assets/left-webcam-plan-BPnbToT4.webp","./assets/left-speaker-plan-DZRwAFhz.webp","./assets/left-webcam-yMRHi3y9.webp","./assets/low-CZ-AK8jh.webp","./assets/mouse-hub-DfR9e7wa.webp","./assets/mouse-hub-plan-GUxLgAwX.webp","./assets/mouse-mouse-DnQksIiY.webp","./assets/mouse-phone-BcEDkg-Z.webp","./assets/mouse-phone-plan-CZ_fElRL.webp","./assets/near-battery-plan-DVJ3Nsff.webp","./assets/near-battery-BYhQwXRG.webp","./assets/near-cable-Dd82YiYr.webp","./assets/near-charger-plan-SwAQTS0x.webp","./assets/near-charger-BOyBmg-a.webp","./assets/near-drive-plan-DNEhRWYo.webp","./assets/near-drive-ThvbHTle.webp","./assets/near-handheld-plan-NX1FTMVh.webp","./assets/near-handheld-ZMOrEMzP.webp","./assets/near-headset-plan-DalccESw.webp","./assets/near-headset-DeklZF4-.webp","./assets/pad-cable-plan-QRkX98UA.webp","./assets/pad-cable-CB64fSKc.webp","./assets/pad-card-fMB8qGDY.webp","./assets/pad-card-plan-BXJXs5_V.webp","./assets/mouse-mouse-plan-DGdCZOZP.webp","./assets/pad-controller-plan-DDU5I8ft.webp","./assets/pad-controller-CudD0zMZ.webp","./assets/near-cable-plan-yc7L7iG8.webp","./assets/pad-handheld-plan-WAoUPsrl.webp","./assets/right-console-plan-DSVQzVqv.webp","./assets/right-console-PyHn_uXs.webp","./assets/right-drive-plan-BdWjU9g_.webp","./assets/right-drive-DvqfOe9Y.webp","./assets/right-fan-plan-94kmeM16.webp","./assets/right-fan-DdTR4bUM.webp","./assets/right-gpu-plan-KlFvI7b2.webp","./assets/right-gpu-CEvAxBRq.webp","./assets/right-lamp-light-5CUHKoYU.webp","./assets/right-lamp-plan-CskKgn6S.webp","./assets/right-lamp-CsAmobKx.webp","./assets/right-laptop-light-CW05h2_T.webp","./assets/right-laptop-plan-C6kOS9TU.webp","./assets/right-laptop-CEtHQRkp.webp","./assets/pane-BLPoIWdf.webp","./assets/right-pc-plan-DPVIRnpC.webp","./assets/right-router-plan-Cd-DrapA.webp","./assets/right-pc-CEKzLyoI.webp","./assets/right-plant-DeVYeIhc.webp","./assets/right-router-BNcF9jOy.webp","./assets/right-speaker-plan-h5aQnxh1.webp","./assets/right-speaker-B_Ako4GO.webp","./assets/right-tv-plan-CxpN3JzH.webp","./assets/right-plant-plan-BLPHNb9c.webp","./assets/right-vr-plan-Qj5n-WJj.webp","./assets/pad-handheld-CoS-PfgP.webp","./assets/room-Czu26skx.webp","./assets/right-vr-CiHNAYX8.webp","./assets/screen-CEJOQnRk.webp","./assets/wall-frame-plan-DRz6Pvj2.webp","./assets/strip-BLOU9MZ-.webp","./assets/wall-frame-ChRiCsEo.webp","./assets/wall-game-plan-CEIx-upI.webp","./assets/wall-game-Bnn5EWAI.webp","./assets/right-tv-yMt11_Xo.webp","./assets/index-Cd4bBm5c.css","./assets/index-HNS_2T_D.js","./assets/Add-C4onglmQ.js","./assets/SteamPage-D5tOpkIV.js","./assets/BackupPage-LzUWgtHq.js","./assets/Help-Bw6A1qC7.js"]; // every script, style, font and picture of this version (vite.config.ts): a page not opened yet works offline too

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
    if (!/\/assets\/[^/]+\.(js|css|woff2|webp)$/.test(req.url) || now.has(req.url)) continue;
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
