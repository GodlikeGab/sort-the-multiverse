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
const SHELL = ["./assets/mona-sans-BMVx8nn_.woff2","./assets/zen-old-mincho-CZBFkEMx.woff2","./assets/paper-CrPP_Jzx.webp","./assets/key-lit-Bwi55oRH.webp","./assets/key-CucrZv8M.webp","./assets/disc-BwwJZMC6.webp","./assets/disc-lit-BJ8kxk26.webp","./assets/beam-BYC9ZXd4.webp","./assets/stroke-6nvq2uZ0.webp","./assets/seal-lift-DDDczCtl.webp","./assets/seal-out-CN4m60bw.webp","./assets/seal-both-7gABlxdD.webp","./assets/seal-tick-5_6GBene.webp","./assets/seal-kaizen-DP24TQRY.webp","./assets/enso-DJY1vP33.webp","./assets/bead-lit-o550W2fp.webp","./assets/golddust-DRl5UKaR.webp","./assets/shaft-DwIXyNAF.webp","./assets/upright0-DQZsreZ4.webp","./assets/upright1-DMvzs4Il.webp","./assets/upright2-DZU-Sy34.webp","./assets/gold-DtfhcaGE.webp","./assets/mona-sans-ext-CQ1tG6In.woff2","./assets/dais-C5eKmjBU.webp","./assets/bead-ApWeOUDe.webp","./assets/clip-B7-HibLG.webp","./assets/dish-CqSdTHS1.webp","./assets/edge10-DgmxZihX.webp","./assets/edge2.5-BTIf-kT3.webp","./assets/edge25-CgaDs7QQ.webp","./assets/edge35-qaXmzeL0.webp","./assets/edge5-Dnx8JHqE.webp","./assets/edge45-Bc0z_UuD.webp","./assets/garden-lit-BqyYtOWD.webp","./assets/garden-pK_lsoPx.webp","./assets/grip-7tGG1CB-.webp","./assets/ground-BPWouySa.webp","./assets/hexr-DE6wI8ku.webp","./assets/hexl-DS9pZgLB.webp","./assets/moon-CufCCqfJ.webp","./assets/nub-DQ3H5R5d.webp","./assets/pin-CHUm5PRJ.webp","./assets/plate10-BN6V8RPs.webp","./assets/plate25-CwS4F8TA.webp","./assets/plate35-CSn7E8-5.webp","./assets/plate2.5-nkRqaocP.webp","./assets/plate45-FKHfXFwF.webp","./assets/ring-DDhWWMJl.webp","./assets/plate5-znivxuBx.webp","./assets/sheet-zEiO75_i.webp","./assets/slab-lit-Df_mLiOW.webp","./assets/slab-CD25ZpoL.webp","./assets/sleeve-CsSqY1pg.webp","./assets/sticks-D9IWYJlr.webp","./assets/slab-up-DpAJ-VDe.webp","./assets/stone0-k6FLNTbG.webp","./assets/stone1-Cj9isx3G.webp","./assets/stone2-C9lf5erw.webp","./assets/stone3-DLf9-yEs.webp","./assets/stone4-CnzlJ-n3.webp","./assets/stone5-CdmgIAAF.webp","./assets/stone6-CudHhBfX.webp","./assets/stone7-D9a2vZIw.webp","./assets/apricot-D9mFR6fX.webp","./assets/apple-BYe1nSRS.webp","./assets/artichoke-B3keyQQW.webp","./assets/avocado-CN_icQEy.webp","./assets/babypotato-DxpF8Opa.webp","./assets/basket-BpQ_UQoK.webp","./assets/beans-B9S81Rgj.webp","./assets/beet-18egcI6-.webp","./assets/banana-Dz3LBANM.webp","./assets/berries-CaYwP6Xy.webp","./assets/beer-CRm2bx0L.webp","./assets/bokchoy-BMWD8D-e.webp","./assets/bread-BRmxsywF.webp","./assets/broccoli-DlSzoH6w.webp","./assets/cabbage-B_UO2r_P.webp","./assets/butter-ChOfXj24.webp","./assets/can-Dqv5Iw_V.webp","./assets/capsule-dmkV2BUx.webp","./assets/carrot-_zKQlgZy.webp","./assets/cheese-CLUJnTTw.webp","./assets/cauliflower-DYY6RbSY.webp","./assets/celery-COS0thZL.webp","./assets/chicken-DhbY8Biu.webp","./assets/chickpeas-B3lOTOJi.webp","./assets/chili-CSh6qAGF.webp","./assets/chips-dEwgEg-r.webp","./assets/corn-DfXZZFlT.webp","./assets/creatine-byaP6p6x.webp","./assets/cucumber-h70Jh-QE.webp","./assets/dip-thODVf56.webp","./assets/coconut-CNCViMF4.webp","./assets/dressing-Dc1BPB1W.webp","./assets/dumpling-Z8ESkJMx.webp","./assets/fennel-DSkFd50A.webp","./assets/dill-CeMY-heI.webp","./assets/eggplant-DUcsUGkH.webp","./assets/fibre-SlvZCMVU.webp","./assets/egg-DDcygM3J.webp","./assets/fish-DhrsWlEx.webp","./assets/fries-BpxO5msp.webp","./assets/flatbread-T6YgaM4j.webp","./assets/flour-Bfoghlc6.webp","./assets/ginger-DMCERDlf.webp","./assets/ground-Cvfan-Id.webp","./assets/herb-DOeeeQG3.webp","./assets/honey-CO8z-YJg.webp","./assets/greens-Bawvc7wo.webp","./assets/hot-CP8Eyex-.webp","./assets/juice-dcyUeuii.webp","./assets/kale-CT-uW1s7.webp","./assets/leek-DLp8KpYb.webp","./assets/lemon-Cwt9_EXA.webp","./assets/jam-CAtpO4Tb.webp","./assets/lemongrass-D0UgOocx.webp","./assets/lentils-3K-RDsvo.webp","./assets/lettuce-DexXKzoN.webp","./assets/lime-CuHc_DY9.webp","./assets/mango-o4IseM8W.webp","./assets/mash-DXpD7lrm.webp","./assets/mayo-CwqfxQHd.webp","./assets/milk-BsE9mHCO.webp","./assets/mint-DJV4Cdi7.webp","./assets/mushroom-CU9B7Ba5.webp","./assets/greenbeans-DiLCwfJi.webp","./assets/grain-KCBDqQDZ.webp","./assets/garlic-CGBvGuYX.webp","./assets/mustard-DVEVYuXi.webp","./assets/noodles-Cg6FoQ0a.webp","./assets/nuts-C9XELMwJ.webp","./assets/oats-Wwp5t4t6.webp","./assets/oil-BwmyWjbx.webp","./assets/olives-VIoQxuib.webp","./assets/orange-D3pbPPnv.webp","./assets/parsley-DSZZHtWK.webp","./assets/pasta-rKOXY1kC.webp","./assets/peanut-BCssR4dz.webp","./assets/onion-hMmqFGSI.webp","./assets/pepper-BZPMpKu3.webp","./assets/pickles-B41I18Yz.webp","./assets/pineapple-CTNoPoOd.webp","./assets/pod-DeT6LvUn.webp","./assets/parsnip-96VUIWYA.webp","./assets/potato-ljQA0bfb.webp","./assets/radish-DH_lVKq3.webp","./assets/raisins-ClmDaBGN.webp","./assets/reddip-CQMkfd5Y.webp","./assets/pork-CEg464Q_.webp","./assets/redcabbage-CdUX3SV5.webp","./assets/redpotato-BwCsvJ3L.webp","./assets/redonion-CWTZl7Me.webp","./assets/rice-C8wzWJW-.webp","./assets/sauce-DSEwTiWz.webp","./assets/scallion-DaYTIwJW.webp","./assets/scallops-bu_QJqEX.webp","./assets/seeds-Dx3ikdM5.webp","./assets/sesame-DB_bBWNz.webp","./assets/shell-DK_KhVX3.webp","./assets/sausage-xTCyeXd9.webp","./assets/slices-BtYwUcyi.webp","./assets/smoothie-BQZG70bW.webp","./assets/sourcream-BqgDtJ73.webp","./assets/shrimp-Cz6SerMN.webp","./assets/soy-CwYelZcD.webp","./assets/spice-BBdueps-.webp","./assets/spicegold-DGQwmAjw.webp","./assets/spicedark-BfTMGOZv.webp","./assets/spicegreen-T_v66Mdq.webp","./assets/squash-C3cJ3yDu.webp","./assets/sprouts-DmrAA-oC.webp","./assets/squid-D26oMyH-.webp","./assets/stalks-DnkFE5bu.webp","./assets/steak-dje68agu.webp","./assets/strips-CjHBnA1N.webp","./assets/sugar--YN__Sym.webp","./assets/sweetpotato-BYt5rkva.webp","./assets/tempeh-DAftYb-m.webp","./assets/tofu-Bom-jYOZ.webp","./assets/tomato-C-fSmUb0.webp","./assets/tuna-OqlvjD87.webp","./assets/vitamins-YFQo9Pv3.webp","./assets/vinegar-XrcluzBn.webp","./assets/whey-EN-VTEyn.webp","./assets/whitecheese-DhHyKURk.webp","./assets/whitefish-CWg3zUfw.webp","./assets/wine-BXxfnPZF.webp","./assets/yogurt-BT_MqhUs.webp","./assets/zucchini-CRwGdXtt.webp","./assets/bag-2KaDOgsL.webp","./assets/bed-eOl3TwDc.webp","./assets/book-C8ENn0SP.webp","./assets/bottle-BdNVAHmR.webp","./assets/brush-DRHK5E-w.webp","./assets/dish-Ca-wEsG7.webp","./assets/dumbbell-DU4ILurD.webp","./assets/lamp-bu1WtHnq.webp","./assets/mat-B8wr7VxP.webp","./assets/mug-ClflynM9.webp","./assets/note-Cp7SjqEx.webp","./assets/phone-DlzIin1O.webp","./assets/planner-B0uEXJe3.webp","./assets/shaker-Di9PbDHo.webp","./assets/shoe-Cu91omoo.webp","./assets/tidy-BxYE7xSY.webp","./assets/shower-x8bQ725Y.webp","./assets/tube-CL1fxAdH.webp","./assets/water-C32Yn326.webp","./assets/alarm-B945_m-t.webp","./assets/brussels-B0FoGdV4.webp","./assets/back-abs-D_T8DN4A.webp","./assets/back-forearms-Bv9JznAY.webp","./assets/back-calves-DnJRStEm.webp","./assets/back-abductors-77plh4k6.webp","./assets/back-glutes-CEkDYGED.webp","./assets/back-hamstrings-DFP-C866.webp","./assets/back-lats-DkoZ43Yj.webp","./assets/back-lowerback-CaCi0-aa.webp","./assets/back-obliques-qMIOR3fY.webp","./assets/back-reardelts-BXu9z6eI.webp","./assets/back-quads-PDLqO4K7.webp","./assets/back-shoulders-Kw5Yxa8g.webp","./assets/back-traps-CXDtvfxL.webp","./assets/back-triceps-DJ9tpmQN.webp","./assets/back-BUr4UNsV.webp","./assets/front-abductors-CGdLT9Wz.webp","./assets/front-abs-5H3d6-4H.webp","./assets/front-adductors-Bm18QTBp.webp","./assets/front-calves-S3qol-Yi.webp","./assets/front-chest-8kLH7ERJ.webp","./assets/front-biceps-VMOovCeO.webp","./assets/front-forearms-BcIZ-kKa.webp","./assets/front-obliques-BnGIk0GK.webp","./assets/front-quads-Bgps0LmP.webp","./assets/front-shoulders-DwXPjsNg.webp","./assets/front-DqgeLDbq.webp","./assets/index-PCs4LOSi.css","./assets/index-DJHG09du.js","./assets/BackupPage-BuJNvwXR.js","./assets/index-C6xHUsg2.js","./assets/Meals-BRSVt6ba.js","./assets/Progress-2WfHHQN9.js","./assets/PlanEditor-Dq0ATh3d.js","./assets/Help-B6BfBesZ.js","./assets/grocery-CoQKjISz.js","./assets/mealrecipe-lFHVEWvl.js","./assets/mealdata-DZsKnEDu.js"]; // every script and style of this version: a page not opened yet works offline too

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
    if (!/\/assets\/[^/]+$/.test(req.url) || now.has(req.url)) continue; // scripts, styles, fonts and the pictures that came with them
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
