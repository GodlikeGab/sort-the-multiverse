// Service worker: keeps a copy of the app itself on the device so it opens
// instantly and works without a connection, and the pictures it has shown (card
// images, covers, logos, faces). Your data is not stored here (it lives in
// IndexedDB); searches, scores and news still come from the network.
//
// Every app has its own copy of this file (the build fills in APP, SKIP and SHELL). The app at
// the site root must leave the other apps' folders alone, since they sit inside its scope.
const APP = "health";
const CACHE = `stm-shell-${APP}-v5`;
const PICS = `stm-pics-${APP}-v1`;
const PICS_MAX = 320;
const SKIP = []; // folders under this scope that belong to other apps
const SHELL = ["./assets/mona-sans-BMVx8nn_.woff2","./assets/zen-old-mincho-BE4R3e7u.woff2","./assets/beam-BYC9ZXd4.webp","./assets/stroke-6nvq2uZ0.webp","./assets/seal-lift-DDDczCtl.webp","./assets/seal-out-CN4m60bw.webp","./assets/seal-both-7gABlxdD.webp","./assets/seal-tick-5_6GBene.webp","./assets/seal-kaizen-DP24TQRY.webp","./assets/enso-DJY1vP33.webp","./assets/moon-COFrVgbk.webp","./assets/upright-DxszUdkh.webp","./assets/mona-sans-ext-CQ1tG6In.woff2","./assets/bead-lit-CASzKVjk.webp","./assets/bead-D21xGSr8.webp","./assets/dais-C5eKmjBU.webp","./assets/disc-Ce7TY_w3.webp","./assets/disc-lit-C0273Gtw.webp","./assets/dish-CqSdTHS1.webp","./assets/garden-lit-B2u3yCUv.webp","./assets/garden-DgJzCx3j.webp","./assets/ground-BPWouySa.webp","./assets/key-lit-B1ABg3ES.webp","./assets/key-C1lY4MFu.webp","./assets/paper-Gi72mDkv.webp","./assets/plate10-BN6V8RPs.webp","./assets/plate25-CwS4F8TA.webp","./assets/plate2.5-nkRqaocP.webp","./assets/plate35-CSn7E8-5.webp","./assets/plate45-FKHfXFwF.webp","./assets/plate5-znivxuBx.webp","./assets/ring-DDhWWMJl.webp","./assets/sheet-C7QEidvM.webp","./assets/sticks-D9IWYJlr.webp","./assets/stone0-C3hDqiqH.webp","./assets/stone1-Ba86Tdwp.webp","./assets/stone2-D0gcoTD2.webp","./assets/stone3-C10mIdaR.webp","./assets/stone4-DaEE2OLW.webp","./assets/stone6-BZrCnVQf.webp","./assets/stone5-DVXOJCxf.webp","./assets/stone7-eVFJo1qW.webp","./assets/apple-CzgJa8Ho.webp","./assets/avocado-CkZvyuR5.webp","./assets/banana-DKCtaZtg.webp","./assets/beans-By8JThv5.webp","./assets/basket-BN3UmuHk.webp","./assets/beet-cMcCEOX8.webp","./assets/berries-k74ba6qG.webp","./assets/bread-jAd0adGm.webp","./assets/butter-D-cxI7mR.webp","./assets/cabbage-B0f-TeyN.webp","./assets/broccoli-SJgYtm3O.webp","./assets/can-khDlvnEK.webp","./assets/carrot-CR3DEAmA.webp","./assets/capsule-Bf0itaxo.webp","./assets/cauliflower-ChGn5N3q.webp","./assets/chicken-BWfZeR4P.webp","./assets/chickpeas-DYj7w8l_.webp","./assets/cheese--mBBAYnu.webp","./assets/chili-RGZGDtDk.webp","./assets/chips-BwzJmDy9.webp","./assets/corn-Ca4PX3Up.webp","./assets/coconut-VzevRYn_.webp","./assets/creatine-BeQ6yEmN.webp","./assets/cucumber-B9wmnuUD.webp","./assets/dip-Bj5b_clv.webp","./assets/dressing-BEDtuJ8E.webp","./assets/dumpling-5pGdti1d.webp","./assets/egg-CjG8CwPM.webp","./assets/eggplant-CKprQIup.webp","./assets/fibre-rDUMO0ub.webp","./assets/fish-B1jmpglr.webp","./assets/flatbread-VRlCYkpL.webp","./assets/flour-RbnciKNI.webp","./assets/fries-CjWbtJ9T.webp","./assets/ginger-CAcIzWDJ.webp","./assets/grain-aUuOAVDn.webp","./assets/greens-Dr7POvgi.webp","./assets/ground-BPPuKI9C.webp","./assets/herb-CFniTuse.webp","./assets/honey-iCghhxMF.webp","./assets/hot-SfqPx6SL.webp","./assets/jam-CliaKdhc.webp","./assets/leek-HEYX9GjF.webp","./assets/lemon-J_1roaxY.webp","./assets/juice-lGe91HN7.webp","./assets/lentils-qRC7aFiU.webp","./assets/lime-D5186BiY.webp","./assets/garlic-BQkD7t8J.webp","./assets/mango-lf8OdCMn.webp","./assets/milk-VUgrq94p.webp","./assets/mayo-zdYUe8K8.webp","./assets/mushroom-OevANCQY.webp","./assets/mustard-BfzXJ69J.webp","./assets/noodles-BHqnFb76.webp","./assets/nuts-ABJFT2Lz.webp","./assets/oil-ui-UiPG_.webp","./assets/oats-DdoebvnR.webp","./assets/onion-CRQ9wTQX.webp","./assets/orange-b2qCZuj0.webp","./assets/pasta-JuKg7Knk.webp","./assets/peanut-BzovYIBW.webp","./assets/pepper-BMPadml2.webp","./assets/pickles-Bw0CABRL.webp","./assets/pineapple-DAufNkzM.webp","./assets/pod-D9mHtXU3.webp","./assets/potato-SlIpQQni.webp","./assets/redonion-C1F7RVOy.webp","./assets/rice-VrTPVvE3.webp","./assets/sausage-DSw8P3tf.webp","./assets/sauce-DnS7_Bn4.webp","./assets/seeds-KAVTN9PF.webp","./assets/scallion-Cl3-SMIK.webp","./assets/sesame-vC6mqAgu.webp","./assets/shell-CnVG1gZG.webp","./assets/slices-Dj-JACi8.webp","./assets/smoothie-BcQGrnSO.webp","./assets/sourcream-Bd-hOL_k.webp","./assets/shrimp-BsOaCj6z.webp","./assets/soy-BgHyhXc5.webp","./assets/spice-DzmFgOo0.webp","./assets/spicedark-DPUyLo2J.webp","./assets/spicegreen-BoOes7CO.webp","./assets/spicegold-koa8JCWY.webp","./assets/sprouts-BWJYUDI4.webp","./assets/squash-VQR69cVp.webp","./assets/stalks-SKw_-yL9.webp","./assets/steak-_lZ3RObk.webp","./assets/sugar-CdEfXxiY.webp","./assets/strips-DnJ7GO05.webp","./assets/tofu-C-TPHjoc.webp","./assets/sweetpotato-B8Vdq9n5.webp","./assets/tempeh-C1s-kuY2.webp","./assets/vinegar-DZYPdRKX.webp","./assets/vitamins-BkdQPrwx.webp","./assets/whey-Cwh1LGXJ.webp","./assets/tomato-B2Go64xp.webp","./assets/whitecheese-CcdGIqca.webp","./assets/whitefish-gbFRaMFn.webp","./assets/yogurt-DzSS571h.webp","./assets/zucchini-F49zCq-b.webp","./assets/bag-CRrqeoMr.webp","./assets/bed-XTe0KakH.webp","./assets/alarm-Db5liSPg.webp","./assets/book-BhUsVu_g.webp","./assets/bottle-wLui-FgI.webp","./assets/brush-DGGqaa0Z.webp","./assets/dish-ClcS0O3D.webp","./assets/dumbbell-BNmO03Tn.webp","./assets/mug-CDavi8mn.webp","./assets/lamp-Dg_TN0mq.webp","./assets/note-npbih-th.webp","./assets/mat-S-XfSXXp.webp","./assets/phone-ZM0pL2GA.webp","./assets/planner-Q0dJbY8W.webp","./assets/shaker-DCc43c2C.webp","./assets/shoe-DlS8O-ZC.webp","./assets/shower-B9_JoarJ.webp","./assets/tidy-CJd2abBR.webp","./assets/tube-DNf9l4hX.webp","./assets/water-C8gzsliq.webp","./assets/body-back-lit-B1PehVqa.webp","./assets/body-front-CgvwVfMM.webp","./assets/body-back-iFABG5Qp.webp","./assets/body-front-lit-k4Qzdb3Q.webp","./assets/reddip-vN4H62LM.webp","./assets/radish-BosAzRUy.webp","./assets/index-AdBf82y8.css","./assets/index-UUbpWEJZ.js","./assets/BackupPage-D6yRrr9f.js","./assets/index-C6xHUsg2.js","./assets/Meals-CaRRSScx.js","./assets/Progress-C1ARPVVN.js","./assets/PlanEditor-BMOZGGb-.js","./assets/Help-CdNrqGrV.js","./assets/grocery-CBMdPXFb.js","./assets/mealrecipe-CfLmoJHC.js","./assets/mealdata-Da0OINER.js"]; // every script and style of this version: a page not opened yet works offline too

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
