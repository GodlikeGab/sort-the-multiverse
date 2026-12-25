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
const SHELL = ["./assets/mona-sans-BMVx8nn_.woff2","./assets/mona-sans-ext-CQ1tG6In.woff2","./assets/body-back-lit-B1PehVqa.webp","./assets/body-back-iFABG5Qp.webp","./assets/body-front-lit-k4Qzdb3Q.webp","./assets/body-front-CgvwVfMM.webp","./assets/calf-B0fhHwJj.webp","./assets/chest-CRSp1atl.webp","./assets/child-D1tElHJL.webp","./assets/cross-xO-4oZcn.webp","./assets/fold-Ctcmvu_c.webp","./assets/four-BpHihR14.webp","./assets/knees-CdYRhxKv.webp","./assets/lunge-BOWH3YhR.webp","./assets/quad-DExTBGxb.webp","./assets/tri-BEMTeb35.webp","./assets/side-Bx80OehL.webp","./assets/wrist-QW2mykLZ.webp","./assets/apple-CzgJa8Ho.webp","./assets/avocado-CkZvyuR5.webp","./assets/basket-BN3UmuHk.webp","./assets/beans-By8JThv5.webp","./assets/beet-cMcCEOX8.webp","./assets/banana-DKCtaZtg.webp","./assets/berries-k74ba6qG.webp","./assets/bread-jAd0adGm.webp","./assets/broccoli-SJgYtm3O.webp","./assets/butter-D-cxI7mR.webp","./assets/cabbage-B0f-TeyN.webp","./assets/can-khDlvnEK.webp","./assets/capsule-Bf0itaxo.webp","./assets/carrot-CR3DEAmA.webp","./assets/cauliflower-ChGn5N3q.webp","./assets/cheese--mBBAYnu.webp","./assets/chicken-BWfZeR4P.webp","./assets/chickpeas-DYj7w8l_.webp","./assets/chili-RGZGDtDk.webp","./assets/chips-BwzJmDy9.webp","./assets/coconut-VzevRYn_.webp","./assets/corn-Ca4PX3Up.webp","./assets/creatine-BeQ6yEmN.webp","./assets/cucumber-B9wmnuUD.webp","./assets/dip-Bj5b_clv.webp","./assets/dressing-BEDtuJ8E.webp","./assets/dumpling-5pGdti1d.webp","./assets/egg-CjG8CwPM.webp","./assets/eggplant-CKprQIup.webp","./assets/fibre-rDUMO0ub.webp","./assets/fish-B1jmpglr.webp","./assets/flatbread-VRlCYkpL.webp","./assets/fries-CjWbtJ9T.webp","./assets/garlic-BQkD7t8J.webp","./assets/flour-RbnciKNI.webp","./assets/ginger-CAcIzWDJ.webp","./assets/grain-aUuOAVDn.webp","./assets/ground-BPPuKI9C.webp","./assets/greens-Dr7POvgi.webp","./assets/herb-CFniTuse.webp","./assets/jam-CliaKdhc.webp","./assets/juice-lGe91HN7.webp","./assets/lemon-J_1roaxY.webp","./assets/leek-HEYX9GjF.webp","./assets/lentils-qRC7aFiU.webp","./assets/lime-D5186BiY.webp","./assets/mango-lf8OdCMn.webp","./assets/mayo-zdYUe8K8.webp","./assets/milk-VUgrq94p.webp","./assets/mustard-BfzXJ69J.webp","./assets/oats-DdoebvnR.webp","./assets/mushroom-OevANCQY.webp","./assets/nuts-ABJFT2Lz.webp","./assets/noodles-BHqnFb76.webp","./assets/oil-ui-UiPG_.webp","./assets/orange-b2qCZuj0.webp","./assets/pasta-JuKg7Knk.webp","./assets/onion-CRQ9wTQX.webp","./assets/peanut-BzovYIBW.webp","./assets/pickles-Bw0CABRL.webp","./assets/pepper-BMPadml2.webp","./assets/pineapple-DAufNkzM.webp","./assets/pod-D9mHtXU3.webp","./assets/potato-SlIpQQni.webp","./assets/radish-BosAzRUy.webp","./assets/reddip-vN4H62LM.webp","./assets/redonion-C1F7RVOy.webp","./assets/rice-VrTPVvE3.webp","./assets/sauce-DnS7_Bn4.webp","./assets/sausage-DSw8P3tf.webp","./assets/scallion-Cl3-SMIK.webp","./assets/hot-SfqPx6SL.webp","./assets/seeds-KAVTN9PF.webp","./assets/sesame-vC6mqAgu.webp","./assets/slices-Dj-JACi8.webp","./assets/shrimp-BsOaCj6z.webp","./assets/shell-CnVG1gZG.webp","./assets/smoothie-BcQGrnSO.webp","./assets/sourcream-Bd-hOL_k.webp","./assets/soy-BgHyhXc5.webp","./assets/spice-DzmFgOo0.webp","./assets/spicedark-DPUyLo2J.webp","./assets/spicegreen-BoOes7CO.webp","./assets/spicegold-koa8JCWY.webp","./assets/sprouts-BWJYUDI4.webp","./assets/squash-VQR69cVp.webp","./assets/steak-_lZ3RObk.webp","./assets/strips-DnJ7GO05.webp","./assets/sugar-CdEfXxiY.webp","./assets/stalks-SKw_-yL9.webp","./assets/tempeh-C1s-kuY2.webp","./assets/tomato-B2Go64xp.webp","./assets/sweetpotato-B8Vdq9n5.webp","./assets/vinegar-DZYPdRKX.webp","./assets/tofu-C-TPHjoc.webp","./assets/whey-Cwh1LGXJ.webp","./assets/whitecheese-CcdGIqca.webp","./assets/whitefish-gbFRaMFn.webp","./assets/yogurt-DzSS571h.webp","./assets/zucchini-F49zCq-b.webp","./assets/vitamins-BkdQPrwx.webp","./assets/bear-Dhd0eanp.webp","./assets/bus-CoHCzZxQ.webp","./assets/car-B5s8ajyE.webp","./assets/elephant-w3LOyDBV.webp","./assets/truck-f3KRBgw9.webp","./assets/whale-DHdl17fV.webp","./assets/alarm-Db5liSPg.webp","./assets/bag-CRrqeoMr.webp","./assets/bed-XTe0KakH.webp","./assets/bottle-wLui-FgI.webp","./assets/brush-DGGqaa0Z.webp","./assets/book-BhUsVu_g.webp","./assets/dish-ClcS0O3D.webp","./assets/dumbbell-BNmO03Tn.webp","./assets/lamp-Dg_TN0mq.webp","./assets/mat-S-XfSXXp.webp","./assets/mug-CDavi8mn.webp","./assets/note-npbih-th.webp","./assets/phone-ZM0pL2GA.webp","./assets/planner-Q0dJbY8W.webp","./assets/shaker-DCc43c2C.webp","./assets/shoe-DlS8O-ZC.webp","./assets/shower-B9_JoarJ.webp","./assets/tidy-CJd2abBR.webp","./assets/tube-DNf9l4hX.webp","./assets/water-C8gzsliq.webp","./assets/piano-Dea9z06N.webp","./assets/honey-iCghhxMF.webp","./assets/index-Cll2rMQq.css","./assets/index-Cakr3KgO.js","./assets/BackupPage-D5ViaJdG.js","./assets/index-C6xHUsg2.js","./assets/Meals-dNaLXPhJ.js","./assets/mealdata-C8mqJVwU.js","./assets/mealmix-QHkyZKsi.js","./assets/Progress-Nls89cyZ.js","./assets/BodyWeight-CI3g56vg.js","./assets/PlanEditor-DZCVwbb6.js","./assets/Stretch-DWk8NLxl.js","./assets/Help-BY-yMvD6.js"]; // every script and style of this version: a page not opened yet works offline too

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
