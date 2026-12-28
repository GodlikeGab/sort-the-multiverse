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
const SHELL = ["./assets/mona-sans-BMVx8nn_.woff2","./assets/almendra-DadPt8-H.woff2","./assets/sign-BUFZqDpD.webp","./assets/quill-B3VNqUwz.woff2","./assets/lintel-BAPlP0C5.webp","./assets/paper-6mtkZrjF.webp","./assets/ledge-COyHHGc6.webp","./assets/chalk-case-UWu3UKiu.webp","./assets/chalk-small-Cd0EPOaU.webp","./assets/cabinet-Cu9_X9ts.webp","./assets/beam-BOWcQZ4-.webp","./assets/note-CeyuuV2-.webp","./assets/bar-iIOSDq9u.webp","./assets/weeks-CAsHKGFX.webp","./assets/brass-hn7rV3o-.webp","./assets/paper2-zgqxS1CS.webp","./assets/chalk-seal-J0zs-wT_.webp","./assets/seal-vo1QEFZU.webp","./assets/board-Csf8lK13.webp","./assets/cellar-D9F1tbdM.webp","./assets/door-DrWYzQPQ.webp","./assets/door-day-CXL7fzS-.webp","./assets/hearth-low-Bb0AQrrh.webp","./assets/hall-DvL1WwHr.webp","./assets/kitchen-Ni_F-Vra.webp","./assets/hearth-C9P3T89d.webp","./assets/logs-CkjQfjzX.webp","./assets/ledger-Dk8lZOiz.webp","./assets/vault-D6kzzM0L.webp","./assets/wanted-DI8hY9xM.webp","./assets/mona-sans-ext-CQ1tG6In.woff2","./assets/arm-DusIiLZR.webp","./assets/bag-BQUGpG9I.webp","./assets/battery-4jG1-Zjm.webp","./assets/brush-BxZRdQ_f.webp","./assets/bulb-C7n9cDf2.webp","./assets/card-BKCO3_B7.webp","./assets/charger-CqO1ZpO4.webp","./assets/console-CCw8_CYY.webp","./assets/controller-CILd2p5U.webp","./assets/desk-CEOFAk-z.webp","./assets/download-A65N0Q9k.webp","./assets/chair-D6jC0aG0.webp","./assets/drive-CU-dLs0h.webp","./assets/cable-Cz9naLiU.webp","./assets/fan-CNnKtRib.webp","./assets/frame-BYest3m8.webp","./assets/game-DYxCNTvy.webp","./assets/handheld-8kD5D4Gf.webp","./assets/headset-BalkC7bW.webp","./assets/hub-C1Q1J2Wq.webp","./assets/keyboard-DX1LZILu.webp","./assets/lamp-BeX800Jv.webp","./assets/laptop-B20N_U2Z.webp","./assets/gpu-Brp7WU2j.webp","./assets/list-CNQTX9NO.webp","./assets/mat-DBMTHsNc.webp","./assets/mic-CDbP15dQ.webp","./assets/monitor-Dg5nWKTL.webp","./assets/mouse-DA8gysz7.webp","./assets/parcel-BKV8qa2-.webp","./assets/pc-Bcn1gta_.webp","./assets/phone-ID3nVLxz.webp","./assets/plant-CSov6gtM.webp","./assets/router-DrrKr_Kr.webp","./assets/shelf-Dk41fIDq.webp","./assets/sofa-DDcHji-Z.webp","./assets/speaker-CU_EWNEB.webp","./assets/spray-Be0Ws4Zb.webp","./assets/star-B7xSOYih.webp","./assets/strip-B7tTjiQz.webp","./assets/tv-ByDIFXJb.webp","./assets/tool-C6xkqGlY.webp","./assets/webcam-B4Ezc10h.webp","./assets/vr-BJmuaY6L.webp","./assets/cat-awake-mcWhc0Se.webp","./assets/cat-twitch-B5EVZCr1.webp","./assets/floor-bag-plan-D_snR-0r.webp","./assets/day-B4MgKdmX.webp","./assets/floor-chair-plan-D-FrIsnD.webp","./assets/floor-chair-CC2PjThD.webp","./assets/floor-parcel-DfUqb3hF.webp","./assets/cat-cat-BeD-fg29.webp","./assets/floor-parcel-plan-Dt3NpQvH.webp","./assets/floor-sofa-plan-CcFZgaJS.webp","./assets/floor-sofa-Dmbu99xc.webp","./assets/floor-bag-CWc2C4jy.webp","./assets/foot-charger-plan-BySfA8fT.webp","./assets/foot-handheld-plan-DD821l4s.webp","./assets/foot-charger-HSa0OMyK.webp","./assets/foot-handheld-Dv745hPw.webp","./assets/foot-hub-plan-Dtqo48mp.webp","./assets/foot-hub-BRdG_A3h.webp","./assets/foot-mic-plan-DZfWx2Lv.webp","./assets/front-console-plan-qrhfOQ9B.webp","./assets/foot-mic-BUEaeLnm.webp","./assets/front-controller-plan-DqLtjPU1.webp","./assets/front-console-EKk9GwdY.webp","./assets/front-controller-BH7584B4.webp","./assets/front-fan-plan-BUjAw826.webp","./assets/front-fan-BRF6O_zl.webp","./assets/front-gpu-plan-Bv9m7UNq.webp","./assets/front-gpu-hBD7LKku.webp","./assets/front-laptop-light-C4Vo9Fh7.webp","./assets/front-laptop-plan-DHHjC9gB.webp","./assets/front-plant-plan-BnUzVz_F.webp","./assets/front-laptop-BG2pJMkW.webp","./assets/front-router-plan-CymHqCWP.webp","./assets/front-speaker-plan-CV50fsLT.webp","./assets/front-router-CcOJQ4lz.webp","./assets/front-speaker-CwGFCrNG.webp","./assets/front-plant-ChIln0Sz.webp","./assets/front-vr-plan-TV9r_jsQ.webp","./assets/front-vr-DhtJZ2-6.webp","./assets/high-shelf-plan-cTn8bwub.webp","./assets/high-shelf-Cq9G2VvN.webp","./assets/keys-keyboard-plan-Bltl6hXj.webp","./assets/keys-keyboard-B43q2mZJ.webp","./assets/keys-laptop-B_XMSBRN.webp","./assets/keys-laptop-plan-D_7qo012.webp","./assets/keys-mat-plan-j0qxvhjb.webp","./assets/keys-mat-DzZt1k7s.webp","./assets/left-bulb-light-BkuRK9-E.webp","./assets/left-bulb-off-C07D5Aj8.webp","./assets/left-bulb-plan-CTgIsn3o.webp","./assets/left-bulb-B_aeRZoT.webp","./assets/left-lamp-light-DeWehVr2.webp","./assets/left-lamp-plan-BM8XPpf4.webp","./assets/left-lamp-BM62tFMo.webp","./assets/left-mic-plan-u5H46Pzb.webp","./assets/left-lamp-off-C_rSSPiz.webp","./assets/left-plant-plan-DyVFKbOD.webp","./assets/left-mic-C-NmccOu.webp","./assets/left-plant-BJP7BlQv.webp","./assets/left-speaker-4AhQbs7x.webp","./assets/mid-bulb-light-D8qR_Va_.webp","./assets/low-CKDQzl-9.webp","./assets/left-router-E3HMehjJ.webp","./assets/mid-bulb-off-YRSJS0ww.webp","./assets/mid-bulb-plan-Cqq_2dbV.webp","./assets/mid-bulb-DIZRwNHI.webp","./assets/mid-console-plan-jS-2kA-o.webp","./assets/mid-console-CFcQ3Gj8.webp","./assets/mid-controller-plan-BmbmECIv.webp","./assets/mid-controller-CgdHxXO1.webp","./assets/mid-mic-plan-DakW23FN.webp","./assets/mid-mic-CQG2Ts1x.webp","./assets/mid-router-plan-DVlueADg.webp","./assets/mid-router-C0FreXDV.webp","./assets/mid-speaker-plan-DOJBCURv.webp","./assets/mid-speaker-CE4SZEO0.webp","./assets/mouse-hub-plan-BJMbsL4L.webp","./assets/mouse-hub-60vAPTZf.webp","./assets/mouse-mouse-plan-CPozio4i.webp","./assets/mouse-phone-plan-2twjCFlR.webp","./assets/mouse-mouse-DPHiLGND.webp","./assets/near-battery-plan-B34_Thi3.webp","./assets/near-battery-CjCyVHrV.webp","./assets/mouse-phone-BHc_O3lc.webp","./assets/near-cable-plan-Bycwssbh.webp","./assets/near-cable-B20ZtwJM.webp","./assets/near-charger-plan-BVAXZ_MW.webp","./assets/near-charger-1UIo6HBK.webp","./assets/near-drive-plan-BN5MO-2C.webp","./assets/near-drive-BsVGwrSI.webp","./assets/near-handheld-plan-Dv51lNpB.webp","./assets/near-handheld-BHH1MJ9Q.webp","./assets/ontop-console-plan-BAlM8q_i.webp","./assets/ontop-controller-plan-CKythTe_.webp","./assets/near-headset-BhyMMceG.webp","./assets/near-headset-plan-CkfU8YIQ.webp","./assets/ontop-console-ucpO3Ch5.webp","./assets/ontop-controller-deBzrDRn.webp","./assets/ontop-plant-plan-CVhABdGK.webp","./assets/ontop-plant-BdFhXPHo.webp","./assets/ontop-router-plan-BPt1l8vD.webp","./assets/ontop-router-BLjoUwNJ.webp","./assets/ontop-speaker-plan-jaTxIGiy.webp","./assets/ontop-speaker-BMSUpCTE.webp","./assets/ontop-vr-By3owDks.webp","./assets/ontop2-console-plan-CfQYyUKe.webp","./assets/ontop-vr-plan-MsWoj8bw.webp","./assets/ontop2-console-CzASF0oi.webp","./assets/ontop2-headset-plan-DWMDr5iD.webp","./assets/ontop2-plant-plan-qPpbfS5B.webp","./assets/ontop2-headset-CZLt8Q2p.webp","./assets/ontop2-router-plan-BOKt-XNO.webp","./assets/ontop2-plant-CulWBsVO.webp","./assets/ontop2-router-BMT2-v52.webp","./assets/ontop2-speaker-plan-CiT89qOZ.webp","./assets/ontop2-speaker-C08IrJI5.webp","./assets/ontop2-vr-CykNLd0i.webp","./assets/ontop2-vr-plan-98SCxmgA.webp","./assets/pad-cable-plan-_Uqmu3Ij.webp","./assets/pad-cable-Sd3MBuu3.webp","./assets/pad-card-plan-CCWX9e7V.webp","./assets/pad-card-D16HT-I6.webp","./assets/pad-controller-plan-DfhrFgfH.webp","./assets/pad-controller-DXNOxYy7.webp","./assets/pad-handheld-plan-qpZSgFYT.webp","./assets/pad-handheld-DUDBE9t9.webp","./assets/paw-battery-plan-LRgnSe6X.webp","./assets/pane-BxvOhWtj.webp","./assets/paw-cable-plan-BH-Jtvi7.webp","./assets/paw-cable-DwZrTwDP.webp","./assets/paw-card-plan-DDowlGEO.webp","./assets/paw-card-BKI_1rdf.webp","./assets/paw-drive-plan-lSj0g79j.webp","./assets/paw-battery-BvS4L7rL.webp","./assets/paw-handheld-plan-CxaPRsCL.webp","./assets/paw-handheld-CTGtcjiQ.webp","./assets/paw-hub-plan-rqsz8hSG.webp","./assets/paw-drive-CQED8A_2.webp","./assets/paw-hub-aBCRLLhI.webp","./assets/paw-phone-plan-DqiBYSTX.webp","./assets/paw-phone-2oERS8tQ.webp","./assets/right-console-DRUjEnol.webp","./assets/right-console-plan-Crhs1HJE.webp","./assets/right-drive-CflOIb0c.webp","./assets/right-drive-plan-D7qaj-Y3.webp","./assets/right-fan-plan-C_Tk0VOm.webp","./assets/right-fan-DuG6R8YZ.webp","./assets/right-gpu-plan-1w5EiygQ.webp","./assets/right-gpu-Dwa_mXDs.webp","./assets/right-lamp-light-B_-ALSxB.webp","./assets/right-lamp-off-gGNU2Zyp.webp","./assets/right-lamp-plan-Blwx686I.webp","./assets/right-lamp-D-em1POj.webp","./assets/right-laptop-light-MldN017U.webp","./assets/right-laptop-plan-BuCwJm8V.webp","./assets/right-laptop-BEn21DIM.webp","./assets/right-pc-light-1_iLguLk.webp","./assets/right-pc-plan-DMLgsBA7.webp","./assets/right-pc-BvqUynz1.webp","./assets/right-plant-plan-qGFw60G6.webp","./assets/right-plant-Y-7qXNuw.webp","./assets/right-router-plan-CTNidA6t.webp","./assets/right-router-B_g3AceG.webp","./assets/right-speaker-plan-D-AusPpY.webp","./assets/right-speaker-Bfl6D02J.webp","./assets/right-tv-plan-CTuEjDa9.webp","./assets/right-tv-I6f2ODer.webp","./assets/right-vr-plan-BJGL7Hxd.webp","./assets/right-vr-BvQ9dlPN.webp","./assets/room-EiOpR1ok.webp","./assets/rotor-D3jgi6NB.webp","./assets/screen-sY2glvER.webp","./assets/strip-ZNT50v1K.webp","./assets/top-webcam-plan-B5Q_Iz6o.webp","./assets/top-webcam-BsKXjTeU.webp","./assets/wall-frame-plan-FgggB6Eh.webp","./assets/wall-frame-Kffm0tn1.webp","./assets/wall-game-plan-DA0p16y5.webp","./assets/wall-game-CQi5Q5uJ.webp","./assets/wall-tv-plan-BAGhBo4S.webp","./assets/wall-tv-DPoAfXg9.webp","./assets/left-speaker-plan-B1onXdkA.webp","./assets/left-router-plan-BtOuy182.webp","./assets/index-3TnYnf9-.css","./assets/index-DIqkEe6z.js","./assets/Add-BO5tLaZp.js","./assets/SteamPage-a2avj25g.js","./assets/BackupPage-CZMSdQFn.js","./assets/Help-b_GAwKvB.js"]; // every script, style, font and picture of this version (vite.config.ts): a page not opened yet works offline too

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
