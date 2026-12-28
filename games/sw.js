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
const SHELL = ["./assets/almendra-DadPt8-H.woff2","./assets/mona-sans-BMVx8nn_.woff2","./assets/sign-DSvVcIJ1.webp","./assets/brass-hn7rV3o-.webp","./assets/paper-6mtkZrjF.webp","./assets/ledge-COyHHGc6.webp","./assets/lintel-BAPlP0C5.webp","./assets/chalk-case-UWu3UKiu.webp","./assets/chalk-small-Cd0EPOaU.webp","./assets/beam-BOWcQZ4-.webp","./assets/cabinet-Cu9_X9ts.webp","./assets/note-CeyuuV2-.webp","./assets/bar-BiRgSSGi.webp","./assets/board-31EsZLF_.webp","./assets/strongbox-BF22OfAX.webp","./assets/seal-Bo1sYThp.webp","./assets/mona-sans-ext-CQ1tG6In.woff2","./assets/cellar-BunzyGVp.webp","./assets/door-BwwMPdJk.webp","./assets/door-day-G1CVj3EE.webp","./assets/hall-CO7ZJN9-.webp","./assets/hearth-DoIHnDGn.webp","./assets/hearth-low-B692m_4x.webp","./assets/ledger-BP0GKgRb.webp","./assets/kettle-BWEeaAma.webp","./assets/arm-DusIiLZR.webp","./assets/bag-BQUGpG9I.webp","./assets/brush-BxZRdQ_f.webp","./assets/cable-Cz9naLiU.webp","./assets/card-BKCO3_B7.webp","./assets/chair-D6jC0aG0.webp","./assets/charger-CqO1ZpO4.webp","./assets/console-CCw8_CYY.webp","./assets/controller-CILd2p5U.webp","./assets/battery-4jG1-Zjm.webp","./assets/desk-CEOFAk-z.webp","./assets/download-A65N0Q9k.webp","./assets/drive-CU-dLs0h.webp","./assets/fan-CNnKtRib.webp","./assets/frame-BYest3m8.webp","./assets/game-DYxCNTvy.webp","./assets/gpu-Brp7WU2j.webp","./assets/handheld-8kD5D4Gf.webp","./assets/headset-BalkC7bW.webp","./assets/keyboard-DX1LZILu.webp","./assets/hub-C1Q1J2Wq.webp","./assets/lamp-BeX800Jv.webp","./assets/mat-DBMTHsNc.webp","./assets/mic-CDbP15dQ.webp","./assets/laptop-B20N_U2Z.webp","./assets/mouse-DA8gysz7.webp","./assets/phone-ID3nVLxz.webp","./assets/list-CNQTX9NO.webp","./assets/plant-CSov6gtM.webp","./assets/router-DrrKr_Kr.webp","./assets/shelf-Dk41fIDq.webp","./assets/sofa-DDcHji-Z.webp","./assets/speaker-CU_EWNEB.webp","./assets/spray-Be0Ws4Zb.webp","./assets/star-B7xSOYih.webp","./assets/strip-B7tTjiQz.webp","./assets/tool-C6xkqGlY.webp","./assets/tv-ByDIFXJb.webp","./assets/vr-BJmuaY6L.webp","./assets/pc-Bcn1gta_.webp","./assets/webcam-B4Ezc10h.webp","./assets/monitor-Dg5nWKTL.webp","./assets/parcel-BKV8qa2-.webp","./assets/bulb-C7n9cDf2.webp","./assets/cat-awake-mj2fpOUc.webp","./assets/cat-twitch-DlbH0hgu.webp","./assets/floor-bag-plan-BoJtmsAe.webp","./assets/floor-bag-CWc2C4jy.webp","./assets/floor-chair-plan-DBaMHUOU.webp","./assets/floor-chair-BKpoF-e6.webp","./assets/day-B4MgKdmX.webp","./assets/floor-parcel-plan-B5MXGCy_.webp","./assets/floor-sofa-plan-3Hx6Wwox.webp","./assets/foot-charger-plan-KezEsiVd.webp","./assets/floor-sofa-Dmbu99xc.webp","./assets/cat-cat-DHK6MLZy.webp","./assets/foot-handheld-plan-DfV1rZOu.webp","./assets/foot-hub-plan-3I61f7Tn.webp","./assets/foot-handheld-Dv745hPw.webp","./assets/foot-charger-HSa0OMyK.webp","./assets/foot-hub-BRdG_A3h.webp","./assets/foot-mic-plan-DTvhMWOZ.webp","./assets/foot-mic-BUEaeLnm.webp","./assets/front-console-plan-CEVoJVFY.webp","./assets/front-console-EKk9GwdY.webp","./assets/front-fan-plan-Dx_8jreA.webp","./assets/front-gpu-plan-Bv1aKwIn.webp","./assets/front-gpu-hBD7LKku.webp","./assets/front-laptop-light-DAxXsl0n.webp","./assets/front-laptop-plan-Cd8iRmwV.webp","./assets/front-fan-BRF6O_zl.webp","./assets/front-laptop-BG2pJMkW.webp","./assets/front-router-plan-BT3Aj0Gt.webp","./assets/front-plant-ChIln0Sz.webp","./assets/front-router-CcOJQ4lz.webp","./assets/front-plant-plan-Cneug4zP.webp","./assets/front-speaker-plan-DpSwocEn.webp","./assets/floor-parcel-DfUqb3hF.webp","./assets/front-vr-plan-CJa07kWK.webp","./assets/front-speaker-CwGFCrNG.webp","./assets/front-vr-DhtJZ2-6.webp","./assets/high-shelf-plan-DJd5eJBN.webp","./assets/high-shelf-Dow4Heve.webp","./assets/keys-keyboard-plan-Pwb-E6pX.webp","./assets/keys-keyboard-B43q2mZJ.webp","./assets/keys-laptop-plan-CBSynB5o.webp","./assets/keys-laptop-B_XMSBRN.webp","./assets/keys-mat-plan-Cu2ygbiI.webp","./assets/keys-mat-DzZt1k7s.webp","./assets/left-bulb-plan-CZY3rPES.webp","./assets/left-bulb-light-Baxn9smW.webp","./assets/left-bulb-B_aeRZoT.webp","./assets/left-lamp-light-Clo_57yX.webp","./assets/left-bulb-off-C07D5Aj8.webp","./assets/left-lamp-plan-CAW9STsM.webp","./assets/left-lamp-Utw7Gkxg.webp","./assets/left-lamp-off-uRqJON1j.webp","./assets/left-mic-plan-TB-yKFwU.webp","./assets/left-plant-plan-C_CEgOcT.webp","./assets/left-mic-C-NmccOu.webp","./assets/left-router-plan-CpAZ0_Cs.webp","./assets/low-CKDQzl-9.webp","./assets/mid-bulb-off-YRSJS0ww.webp","./assets/mid-bulb-plan-BHQZn45v.webp","./assets/mid-bulb-DIZRwNHI.webp","./assets/mid-console-plan-DB4XM-2F.webp","./assets/mid-console-CFcQ3Gj8.webp","./assets/left-plant-BJP7BlQv.webp","./assets/mid-controller-plan-BTa2J5Hj.webp","./assets/mid-controller-CgdHxXO1.webp","./assets/left-speaker-4AhQbs7x.webp","./assets/mid-bulb-light-CWKgZOId.webp","./assets/mid-mic-plan-BZx2-SDh.webp","./assets/mid-router-plan-DybRL0MX.webp","./assets/mid-mic-CQG2Ts1x.webp","./assets/mid-router-C0FreXDV.webp","./assets/mid-speaker-plan-BiCNEjX1.webp","./assets/mid-speaker-CE4SZEO0.webp","./assets/mouse-hub-plan-CRv7ofyi.webp","./assets/mouse-hub-60vAPTZf.webp","./assets/mouse-mouse-DPHiLGND.webp","./assets/mouse-mouse-plan-CQpDYP3T.webp","./assets/mouse-phone-plan-CrwPQTO7.webp","./assets/mouse-phone-BHc_O3lc.webp","./assets/near-battery-plan-B9KyUtBW.webp","./assets/near-battery-CjCyVHrV.webp","./assets/near-cable-plan-FrW2o8r9.webp","./assets/near-cable-B20ZtwJM.webp","./assets/near-charger-plan-CtpIF_cc.webp","./assets/near-charger-1UIo6HBK.webp","./assets/near-drive-plan-BHUiA8kI.webp","./assets/near-drive-BsVGwrSI.webp","./assets/near-handheld-plan-C1X33Cr4.webp","./assets/near-handheld-BHH1MJ9Q.webp","./assets/near-headset-plan-CWF5-Ud5.webp","./assets/near-headset-BhyMMceG.webp","./assets/ontop-console-plan-V7mmaF1C.webp","./assets/ontop-console-ucpO3Ch5.webp","./assets/ontop-plant-plan-CMT7gQqt.webp","./assets/ontop-plant-BdFhXPHo.webp","./assets/ontop-router-plan-CjPAuNkL.webp","./assets/ontop-router-BLjoUwNJ.webp","./assets/ontop-speaker-BMSUpCTE.webp","./assets/ontop-speaker-plan-BDl0YY5b.webp","./assets/ontop-vr-plan-ycw5_SBc.webp","./assets/ontop-vr-By3owDks.webp","./assets/ontop2-console-plan-DhBiBf5U.webp","./assets/ontop2-console-CzASF0oi.webp","./assets/ontop2-headset-plan-CL2i2Uel.webp","./assets/ontop2-headset-CZLt8Q2p.webp","./assets/ontop2-plant-CulWBsVO.webp","./assets/ontop2-router-plan-twPv78n9.webp","./assets/ontop2-plant-plan-DTVgPvxn.webp","./assets/ontop2-router-BMT2-v52.webp","./assets/ontop2-speaker-plan-Ci9kpVSb.webp","./assets/ontop2-speaker-C08IrJI5.webp","./assets/ontop2-vr-plan-DH1wLn18.webp","./assets/ontop2-vr-CykNLd0i.webp","./assets/pad-cable-plan-BkpIChXv.webp","./assets/pad-cable-Sd3MBuu3.webp","./assets/pad-card-plan-DQxvx1C6.webp","./assets/pad-card-D16HT-I6.webp","./assets/pad-controller-plan-C9OmT14j.webp","./assets/pad-handheld-plan-CHBcJmZF.webp","./assets/left-speaker-plan-Coj7YjDH.webp","./assets/pad-handheld-DUDBE9t9.webp","./assets/pane-BxvOhWtj.webp","./assets/paw-battery-plan-C22B7U0X.webp","./assets/paw-battery-BvS4L7rL.webp","./assets/paw-cable-plan-BPnhhhEy.webp","./assets/paw-cable-DwZrTwDP.webp","./assets/paw-card-plan-CkuB-U5F.webp","./assets/paw-card-BKI_1rdf.webp","./assets/paw-drive-plan-DqA6NwPW.webp","./assets/paw-drive-CQED8A_2.webp","./assets/paw-handheld-plan-zcvIw_1Q.webp","./assets/paw-handheld-CTGtcjiQ.webp","./assets/paw-hub-plan-sj2q9q26.webp","./assets/paw-hub-aBCRLLhI.webp","./assets/paw-phone-plan-rqXabeam.webp","./assets/paw-phone-2oERS8tQ.webp","./assets/right-console-plan-6Vstl02N.webp","./assets/right-drive-plan-BoZdPNfa.webp","./assets/right-console-DRUjEnol.webp","./assets/right-fan-plan-DAPwjBUy.webp","./assets/right-drive-CflOIb0c.webp","./assets/left-router-E3HMehjJ.webp","./assets/right-gpu-plan-DWtc5niq.webp","./assets/right-gpu-Dwa_mXDs.webp","./assets/right-lamp-off-gGNU2Zyp.webp","./assets/right-fan-DuG6R8YZ.webp","./assets/right-lamp-plan-el9ZoR3d.webp","./assets/right-laptop-light-DD8pYHeP.webp","./assets/right-laptop-plan-Cvzrx17f.webp","./assets/right-lamp-D-em1POj.webp","./assets/right-pc-light-C7Lk7nau.webp","./assets/right-lamp-light-_AzGtkil.webp","./assets/right-pc-plan-BE6sK_IE.webp","./assets/right-laptop-BEn21DIM.webp","./assets/right-pc-BvqUynz1.webp","./assets/right-plant-plan-DUeT7fI6.webp","./assets/right-router-plan-CfeiQlZ5.webp","./assets/right-plant-Y-7qXNuw.webp","./assets/right-router-B_g3AceG.webp","./assets/right-speaker-Bfl6D02J.webp","./assets/right-tv-plan-CidOt1-V.webp","./assets/right-speaker-plan-OwpWturE.webp","./assets/right-tv-I6f2ODer.webp","./assets/right-vr-plan-BTMHMm2W.webp","./assets/right-vr-BvQ9dlPN.webp","./assets/screen-sY2glvER.webp","./assets/rotor-D3jgi6NB.webp","./assets/top-webcam-plan-BSzI2b_g.webp","./assets/top-webcam-BsKXjTeU.webp","./assets/room-EiOpR1ok.webp","./assets/strip-ZNT50v1K.webp","./assets/wall-frame-plan-DH-svDMJ.webp","./assets/wall-frame-Kffm0tn1.webp","./assets/wall-game-plan-CNNo0qfH.webp","./assets/wall-tv-plan-CKQgtOWW.webp","./assets/wall-game-CQi5Q5uJ.webp","./assets/wall-tv-DPoAfXg9.webp","./assets/pad-controller-DXNOxYy7.webp","./assets/index-Dl4JZreL.css","./assets/index-KaAKJ9CJ.js","./assets/Add-Dqqa79nF.js","./assets/SteamPage-5ryiAD-c.js","./assets/BackupPage-COjqakkp.js","./assets/Help-D8zI9Mo3.js"]; // every script, style, font and picture of this version (vite.config.ts): a page not opened yet works offline too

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
