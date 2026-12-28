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
const SHELL = ["./assets/mona-sans-BMVx8nn_.woff2","./assets/almendra-DadPt8-H.woff2","./assets/sign-BUFZqDpD.webp","./assets/quill-B3VNqUwz.woff2","./assets/oak-CcZzVH5N.webp","./assets/brass-D3KxUNt6.webp","./assets/paper-DxjShQfE.webp","./assets/lintel-CSfiyCZa.webp","./assets/ledge-DwaAbOLQ.webp","./assets/chalk-case-UWu3UKiu.webp","./assets/cabinet-BNQJvQiw.webp","./assets/chalk-small-Cd0EPOaU.webp","./assets/note-wNzX26Md.webp","./assets/weeks-D1EUDreA.webp","./assets/paper2-DwfB7j9y.webp","./assets/chalk-seal-J0zs-wT_.webp","./assets/seal-vo1QEFZU.webp","./assets/bar-DJcP2Rle.webp","./assets/beam-C_gFx_gI.webp","./assets/board-BmefKHkK.webp","./assets/cellar-BEb1fjcM.webp","./assets/door-sI9eq9F3.webp","./assets/door-day-B9Dcoe6k.webp","./assets/hall-D0-zswyX.webp","./assets/hearth-C7rUKPS6.webp","./assets/ledger-CpkTQfQ_.webp","./assets/hearth-low-BnvAtUxe.webp","./assets/logs-BpQiWS6s.webp","./assets/kitchen-Bp9AkfMB.webp","./assets/vault-DoxjABnz.webp","./assets/wanted-Dh7XkotK.webp","./assets/mona-sans-ext-CQ1tG6In.woff2","./assets/bag-BQUGpG9I.webp","./assets/arm-DusIiLZR.webp","./assets/brush-BxZRdQ_f.webp","./assets/cable-Cz9naLiU.webp","./assets/battery-4jG1-Zjm.webp","./assets/charger-CqO1ZpO4.webp","./assets/bulb-C7n9cDf2.webp","./assets/card-BKCO3_B7.webp","./assets/controller-CILd2p5U.webp","./assets/console-CCw8_CYY.webp","./assets/desk-CEOFAk-z.webp","./assets/download-A65N0Q9k.webp","./assets/drive-CU-dLs0h.webp","./assets/fan-CNnKtRib.webp","./assets/frame-BYest3m8.webp","./assets/chair-D6jC0aG0.webp","./assets/game-DYxCNTvy.webp","./assets/gpu-Brp7WU2j.webp","./assets/handheld-8kD5D4Gf.webp","./assets/headset-BalkC7bW.webp","./assets/lamp-BeX800Jv.webp","./assets/keyboard-DX1LZILu.webp","./assets/hub-C1Q1J2Wq.webp","./assets/list-CNQTX9NO.webp","./assets/mat-DBMTHsNc.webp","./assets/laptop-B20N_U2Z.webp","./assets/mic-CDbP15dQ.webp","./assets/monitor-Dg5nWKTL.webp","./assets/mouse-DA8gysz7.webp","./assets/parcel-BKV8qa2-.webp","./assets/pc-Bcn1gta_.webp","./assets/phone-ID3nVLxz.webp","./assets/plant-CSov6gtM.webp","./assets/router-DrrKr_Kr.webp","./assets/shelf-Dk41fIDq.webp","./assets/sofa-DDcHji-Z.webp","./assets/speaker-CU_EWNEB.webp","./assets/star-B7xSOYih.webp","./assets/strip-B7tTjiQz.webp","./assets/tool-C6xkqGlY.webp","./assets/spray-Be0Ws4Zb.webp","./assets/tv-ByDIFXJb.webp","./assets/vr-BJmuaY6L.webp","./assets/webcam-B4Ezc10h.webp","./assets/cat-twitch-DL2j23DS.webp","./assets/cat-cat-BDyrbMuH.webp","./assets/day-C_23sHav.webp","./assets/floor-bag-D10TPizj.webp","./assets/floor-chair-plan-D-FrIsnD.webp","./assets/floor-chair-CE2iVAoV.webp","./assets/floor-parcel-plan-Dt3NpQvH.webp","./assets/floor-parcel-wqj5nUS5.webp","./assets/cat-awake-BczYa_Ku.webp","./assets/floor-sofa-plan-CcFZgaJS.webp","./assets/floor-sofa-CMWlXkOP.webp","./assets/foot-charger-plan-BySfA8fT.webp","./assets/foot-handheld-plan-DD821l4s.webp","./assets/foot-handheld-DvbnqmU1.webp","./assets/floor-bag-plan-D_snR-0r.webp","./assets/foot-hub-plan-Dtqo48mp.webp","./assets/foot-charger-Mg1OhLnk.webp","./assets/foot-hub-C0umss04.webp","./assets/foot-mic-plan-DZfWx2Lv.webp","./assets/front-console-plan-qrhfOQ9B.webp","./assets/foot-mic-B2-85P5P.webp","./assets/front-console-Bm_X_Ola.webp","./assets/front-controller-plan-DqLtjPU1.webp","./assets/front-controller-CA_TvEm5.webp","./assets/front-fan-plan-BUjAw826.webp","./assets/front-fan-CgTkmfLX.webp","./assets/front-gpu-plan-Bv9m7UNq.webp","./assets/front-gpu-3b4-xLvi.webp","./assets/front-laptop-light-C4Vo9Fh7.webp","./assets/front-laptop-plan-DHHjC9gB.webp","./assets/front-laptop-DgN4n5fC.webp","./assets/front-plant-plan-BnUzVz_F.webp","./assets/front-plant-CQ5Sb-k6.webp","./assets/front-router-plan-CymHqCWP.webp","./assets/front-router-KtKJPxnl.webp","./assets/front-speaker-B7fi2Tw6.webp","./assets/front-vr-plan-TV9r_jsQ.webp","./assets/front-vr-C0ur2kuP.webp","./assets/front-speaker-plan-CV50fsLT.webp","./assets/high-shelf-plan-cTn8bwub.webp","./assets/keys-keyboard-plan-Bltl6hXj.webp","./assets/keys-keyboard-CtueoWvT.webp","./assets/keys-laptop-CtgOxfCK.webp","./assets/keys-mat-plan-j0qxvhjb.webp","./assets/high-shelf-CrwoEnsc.webp","./assets/keys-laptop-plan-D_7qo012.webp","./assets/left-bulb-light-BkuRK9-E.webp","./assets/keys-mat-lM1YqZ6-.webp","./assets/left-bulb-plan-CTgIsn3o.webp","./assets/left-bulb-72mDTB87.webp","./assets/left-lamp-light-DeWehVr2.webp","./assets/left-lamp-off-BmHDeHPU.webp","./assets/left-lamp-plan-BM8XPpf4.webp","./assets/left-lamp-BMHI_Etf.webp","./assets/left-mic-plan-u5H46Pzb.webp","./assets/left-mic-D9V9rvng.webp","./assets/left-plant-plan-DyVFKbOD.webp","./assets/left-plant-BJTa_zje.webp","./assets/left-bulb-off-WBZ8Q6AW.webp","./assets/left-router-BxMoLaV6.webp","./assets/mid-bulb-light-D8qR_Va_.webp","./assets/left-speaker-plan-B1onXdkA.webp","./assets/mid-bulb-off-DS8L6mns.webp","./assets/low-BfK7pBz7.webp","./assets/mid-bulb-plan-Cqq_2dbV.webp","./assets/mid-console-plan-jS-2kA-o.webp","./assets/mid-controller-plan-BmbmECIv.webp","./assets/mid-controller-D9xhr2HW.webp","./assets/mid-mic-plan-DakW23FN.webp","./assets/mid-bulb-D8IisCeC.webp","./assets/mid-console-shT_P5c1.webp","./assets/mid-mic-Caw5fUs7.webp","./assets/mid-router-3NKRuLVW.webp","./assets/mid-router-plan-DVlueADg.webp","./assets/mid-speaker-BA_rOML7.webp","./assets/mid-speaker-plan-DOJBCURv.webp","./assets/mouse-hub-plan-BJMbsL4L.webp","./assets/mouse-hub-BaVraXRi.webp","./assets/mouse-mouse-CHTL5uNS.webp","./assets/mouse-phone-plan-2twjCFlR.webp","./assets/mouse-mouse-plan-CPozio4i.webp","./assets/mouse-phone-C6D9m26m.webp","./assets/near-battery-plan-B34_Thi3.webp","./assets/near-battery-DI4t3xuj.webp","./assets/near-cable-plan-Bycwssbh.webp","./assets/near-cable-BF8_OMHk.webp","./assets/near-charger-plan-BVAXZ_MW.webp","./assets/near-charger-CuziJLXf.webp","./assets/near-drive-Cm4SkmCb.webp","./assets/near-drive-plan-BN5MO-2C.webp","./assets/near-handheld-plan-Dv51lNpB.webp","./assets/near-handheld-Mr1kU0pz.webp","./assets/left-speaker-C2flVv0G.webp","./assets/near-headset-plan-CkfU8YIQ.webp","./assets/near-headset-CcKpK-cJ.webp","./assets/ontop-console-plan-BAlM8q_i.webp","./assets/ontop-controller-BTcRl6yK.webp","./assets/ontop-controller-plan-CKythTe_.webp","./assets/ontop-plant-plan-CVhABdGK.webp","./assets/ontop-console-Bv2XP68M.webp","./assets/ontop-plant-5iJo8Ro7.webp","./assets/ontop-router-plan-BPt1l8vD.webp","./assets/ontop-router-Ds2ZA41D.webp","./assets/ontop-speaker-B32vtGVw.webp","./assets/ontop-speaker-plan-jaTxIGiy.webp","./assets/ontop-vr-plan-MsWoj8bw.webp","./assets/ontop-vr-PJHsIMts.webp","./assets/ontop2-console-plan-CfQYyUKe.webp","./assets/ontop2-console-CkHxMBPP.webp","./assets/ontop2-headset-plan-DWMDr5iD.webp","./assets/ontop2-headset-BZG-Z0dD.webp","./assets/ontop2-plant-C9eUknFd.webp","./assets/ontop2-plant-plan-qPpbfS5B.webp","./assets/ontop2-router-plan-BOKt-XNO.webp","./assets/ontop2-speaker-plan-CiT89qOZ.webp","./assets/left-router-plan-BtOuy182.webp","./assets/ontop2-router-b1DdlDPg.webp","./assets/ontop2-vr-plan-98SCxmgA.webp","./assets/pad-cable-plan-_Uqmu3Ij.webp","./assets/pad-cable-DQaZqNVF.webp","./assets/pad-card-plan-CCWX9e7V.webp","./assets/ontop2-vr-8hEjEH91.webp","./assets/pad-card-BTGNn1Xp.webp","./assets/pad-controller-plan-DfhrFgfH.webp","./assets/pad-handheld-plan-qpZSgFYT.webp","./assets/pad-controller-gqTOS53a.webp","./assets/pad-handheld-BjSx17Ic.webp","./assets/pane-BxvOhWtj.webp","./assets/ontop2-speaker-D266G1Pp.webp","./assets/paw-battery-BUDJYT4e.webp","./assets/paw-cable-plan-BH-Jtvi7.webp","./assets/paw-cable-1TLRrxJ_.webp","./assets/paw-card-plan-DDowlGEO.webp","./assets/paw-card-B57fk5PI.webp","./assets/paw-battery-plan-LRgnSe6X.webp","./assets/paw-drive-CEVeW5Zv.webp","./assets/paw-handheld-D7UY-s7Z.webp","./assets/paw-hub-plan-rqsz8hSG.webp","./assets/paw-hub-DomJSePt.webp","./assets/paw-drive-plan-lSj0g79j.webp","./assets/paw-phone-plan-DqiBYSTX.webp","./assets/paw-phone-D1nmFAtG.webp","./assets/right-console-plan-Crhs1HJE.webp","./assets/right-console-DUUfBaYE.webp","./assets/right-drive-plan-D7qaj-Y3.webp","./assets/right-fan-plan-C_Tk0VOm.webp","./assets/right-drive-DRMvcDpn.webp","./assets/right-gpu-plan-1w5EiygQ.webp","./assets/right-gpu-C6FqBVGS.webp","./assets/right-fan-BtxXhCfi.webp","./assets/right-lamp-plan-Blwx686I.webp","./assets/right-lamp-CgCPU1f_.webp","./assets/right-lamp-off-B8BgcMFB.webp","./assets/right-laptop-light-MldN017U.webp","./assets/right-laptop-plan-BuCwJm8V.webp","./assets/right-pc-plan-DMLgsBA7.webp","./assets/right-lamp-light-B_-ALSxB.webp","./assets/right-pc-light-1_iLguLk.webp","./assets/right-plant-plan-qGFw60G6.webp","./assets/right-router-plan-CTNidA6t.webp","./assets/right-laptop-DX3M56Es.webp","./assets/right-plant--IwCu_PI.webp","./assets/right-pc-ADBubjMy.webp","./assets/right-speaker-plan-D-AusPpY.webp","./assets/right-router-BH-OsGWx.webp","./assets/right-tv-plan-CTuEjDa9.webp","./assets/paw-handheld-plan-CxaPRsCL.webp","./assets/right-speaker-D3oRHmIg.webp","./assets/right-vr-plan-BJGL7Hxd.webp","./assets/right-vr-CPe2Kq2d.webp","./assets/rotor-D3jgi6NB.webp","./assets/right-tv-C63RgNHR.webp","./assets/top-webcam-plan-B5Q_Iz6o.webp","./assets/top-webcam-BhbvfbwC.webp","./assets/wall-frame-plan-FgggB6Eh.webp","./assets/wall-game-plan-DA0p16y5.webp","./assets/screen-sY2glvER.webp","./assets/wall-tv-plan-BAGhBo4S.webp","./assets/wall-frame-Bg4723IT.webp","./assets/wall-tv-Cj2HZr3I.webp","./assets/wall-game-CBQEWV6T.webp","./assets/room-Bvi9LyAk.webp","./assets/strip-ZNT50v1K.webp","./assets/index-BwOltH8m.css","./assets/index-BRy5gGQn.js","./assets/Add-Cu9jkb9n.js","./assets/SteamPage-44Hjj6Vh.js","./assets/BackupPage-5zMBhNOY.js","./assets/Help-sykwRMN_.js"]; // every script, style, font and picture of this version (vite.config.ts): a page not opened yet works offline too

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
  // A line that hangs (one bar, a lift) neither answers nor fails: after a moment the saved copy opens,
  // and what still arrives is kept for the next time.
  if (req.mode === 'navigate') {
    const saved = () => caches.open(CACHE).then((c) => c.match('./'));
    const newest = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(async (res) => {
      // The server is having a bad moment: the saved copy opens instead, and is never overwritten by an error page.
      if (!res.ok) return (await saved()) ?? res;
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put('./', copy));
      return res;
    });
    const late = new Promise((ok) => setTimeout(ok, 2500)).then(saved).then((hit) => hit ?? newest);
    e.waitUntil(newest.catch(() => {}));
    e.respondWith(Promise.race([newest, late]).catch(saved));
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
