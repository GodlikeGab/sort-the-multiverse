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
const SHELL = ["./assets/zen-old-mincho-CZBFkEMx.woff2","./assets/mona-sans-BMVx8nn_.woff2","./assets/paper-CrPP_Jzx.webp","./assets/key-lit-Bwi55oRH.webp","./assets/key-CucrZv8M.webp","./assets/disc-BwwJZMC6.webp","./assets/disc-lit-BJ8kxk26.webp","./assets/beam-BYC9ZXd4.webp","./assets/stroke-6nvq2uZ0.webp","./assets/seal-lift-DDDczCtl.webp","./assets/seal-out-CN4m60bw.webp","./assets/seal-both-7gABlxdD.webp","./assets/seal-tick-5_6GBene.webp","./assets/seal-kaizen-DP24TQRY.webp","./assets/enso-DJY1vP33.webp","./assets/bead-lit-o550W2fp.webp","./assets/golddust-DRl5UKaR.webp","./assets/shaft-DwIXyNAF.webp","./assets/upright0-DQZsreZ4.webp","./assets/upright1-DMvzs4Il.webp","./assets/upright2-DZU-Sy34.webp","./assets/gold-DtfhcaGE.webp","./assets/mona-sans-ext-CQ1tG6In.woff2","./assets/bead-ApWeOUDe.webp","./assets/clip-B7-HibLG.webp","./assets/dais-C5eKmjBU.webp","./assets/edge10-DgmxZihX.webp","./assets/edge2.5-BTIf-kT3.webp","./assets/edge25-CgaDs7QQ.webp","./assets/edge35-qaXmzeL0.webp","./assets/edge5-Dnx8JHqE.webp","./assets/edge45-Bc0z_UuD.webp","./assets/dish-CNg0IdUC.webp","./assets/garden-lit-BqyYtOWD.webp","./assets/garden-pK_lsoPx.webp","./assets/grip-7tGG1CB-.webp","./assets/ground-BPWouySa.webp","./assets/hexl-DS9pZgLB.webp","./assets/hexr-DE6wI8ku.webp","./assets/moon-CufCCqfJ.webp","./assets/nub-DQ3H5R5d.webp","./assets/pin-CHUm5PRJ.webp","./assets/plate10-BN6V8RPs.webp","./assets/plate2.5-nkRqaocP.webp","./assets/plate35-CSn7E8-5.webp","./assets/plate25-CwS4F8TA.webp","./assets/plate45-FKHfXFwF.webp","./assets/plate5-znivxuBx.webp","./assets/ring-DDhWWMJl.webp","./assets/sheet-zEiO75_i.webp","./assets/slab-lit-Df_mLiOW.webp","./assets/slab-up-DpAJ-VDe.webp","./assets/slab-CD25ZpoL.webp","./assets/sleeve-CsSqY1pg.webp","./assets/sticks-B4dKvORd.webp","./assets/stone0-k6FLNTbG.webp","./assets/stone1-Cj9isx3G.webp","./assets/stone2-C9lf5erw.webp","./assets/stone3-DLf9-yEs.webp","./assets/stone4-CnzlJ-n3.webp","./assets/stone5-CdmgIAAF.webp","./assets/stone6-CudHhBfX.webp","./assets/stone7-D9a2vZIw.webp","./assets/apple-BYe1nSRS.webp","./assets/apricot-D9mFR6fX.webp","./assets/avocado-CN_icQEy.webp","./assets/artichoke-B3keyQQW.webp","./assets/babypotato-DxpF8Opa.webp","./assets/baguette-xcn2w2YM.webp","./assets/banana-Dz3LBANM.webp","./assets/bao-BW0jM0K9.webp","./assets/basket-BpQ_UQoK.webp","./assets/beans-B9S81Rgj.webp","./assets/beer-CRm2bx0L.webp","./assets/beet-18egcI6-.webp","./assets/berries-CaYwP6Xy.webp","./assets/bokchoy-BMWD8D-e.webp","./assets/bread-BRmxsywF.webp","./assets/broccoli-DlSzoH6w.webp","./assets/brussels-B0FoGdV4.webp","./assets/bun-DH0z_74L.webp","./assets/butter-ChOfXj24.webp","./assets/cabbage-B_UO2r_P.webp","./assets/can-Dqv5Iw_V.webp","./assets/capsule-dmkV2BUx.webp","./assets/carrot-_zKQlgZy.webp","./assets/cashew-KIfAsbxi.webp","./assets/cauliflower-DYY6RbSY.webp","./assets/celery-COS0thZL.webp","./assets/cheese-CLUJnTTw.webp","./assets/chicken-DhbY8Biu.webp","./assets/chickpeas-B3lOTOJi.webp","./assets/chili-CSh6qAGF.webp","./assets/coconut-CNCViMF4.webp","./assets/chips-dEwgEg-r.webp","./assets/corn-DfXZZFlT.webp","./assets/cucumber-h70Jh-QE.webp","./assets/creatine-byaP6p6x.webp","./assets/dill-CeMY-heI.webp","./assets/dip-thODVf56.webp","./assets/dressing-Dc1BPB1W.webp","./assets/dumpling-Z8ESkJMx.webp","./assets/egg-DDcygM3J.webp","./assets/eggplant-DUcsUGkH.webp","./assets/fennel-DSkFd50A.webp","./assets/fibre-SlvZCMVU.webp","./assets/fries-BpxO5msp.webp","./assets/ginger-DMCERDlf.webp","./assets/garlic-CGBvGuYX.webp","./assets/grain-KCBDqQDZ.webp","./assets/greenbeans-DiLCwfJi.webp","./assets/flour-Bfoghlc6.webp","./assets/greens-Bawvc7wo.webp","./assets/ground-Cvfan-Id.webp","./assets/herb-DOeeeQG3.webp","./assets/hot-CP8Eyex-.webp","./assets/jam-CAtpO4Tb.webp","./assets/juice-dcyUeuii.webp","./assets/kale-CT-uW1s7.webp","./assets/hazelnut-Chdexupr.webp","./assets/leek-DLp8KpYb.webp","./assets/lemon-Cwt9_EXA.webp","./assets/lemongrass-D0UgOocx.webp","./assets/lentils-3K-RDsvo.webp","./assets/lettuce-DexXKzoN.webp","./assets/lime-CuHc_DY9.webp","./assets/honey-CO8z-YJg.webp","./assets/mango-o4IseM8W.webp","./assets/mash-DXpD7lrm.webp","./assets/mayo-CwqfxQHd.webp","./assets/milk-BsE9mHCO.webp","./assets/muffin-YLPagaR4.webp","./assets/mint-DJV4Cdi7.webp","./assets/mushroom-CU9B7Ba5.webp","./assets/mustard-DVEVYuXi.webp","./assets/oats-Wwp5t4t6.webp","./assets/noodles-Cg6FoQ0a.webp","./assets/oil-BwmyWjbx.webp","./assets/onion-hMmqFGSI.webp","./assets/nuts-C9XELMwJ.webp","./assets/olives-VIoQxuib.webp","./assets/orange-D3pbPPnv.webp","./assets/parsnip-96VUIWYA.webp","./assets/parsley-DSZZHtWK.webp","./assets/peanut-BCssR4dz.webp","./assets/peanuts-Bskll3SH.webp","./assets/pickles-B41I18Yz.webp","./assets/pistachio-2ffcsEkg.webp","./assets/pepper-BZPMpKu3.webp","./assets/pineapple-CTNoPoOd.webp","./assets/pod-DeT6LvUn.webp","./assets/pasta-rKOXY1kC.webp","./assets/pork-CEg464Q_.webp","./assets/potato-ljQA0bfb.webp","./assets/poultry-B57q4qZ4.webp","./assets/pumpkinseeds-B2P-oE_T.webp","./assets/radish-DH_lVKq3.webp","./assets/redcabbage-CdUX3SV5.webp","./assets/raisins-ClmDaBGN.webp","./assets/redonion-CWTZl7Me.webp","./assets/reddip-CQMkfd5Y.webp","./assets/rice-C8wzWJW-.webp","./assets/redpotato-BwCsvJ3L.webp","./assets/sauce-DSEwTiWz.webp","./assets/sausage-xTCyeXd9.webp","./assets/scallion-DaYTIwJW.webp","./assets/scallops-bu_QJqEX.webp","./assets/seeds-Dx3ikdM5.webp","./assets/sesame-DB_bBWNz.webp","./assets/shell-DK_KhVX3.webp","./assets/shrimp-Cz6SerMN.webp","./assets/slices-BtYwUcyi.webp","./assets/smoothie-BQZG70bW.webp","./assets/soy-CwYelZcD.webp","./assets/spice-BBdueps-.webp","./assets/spicedark-BfTMGOZv.webp","./assets/sourcream-BqgDtJ73.webp","./assets/spicegold-DGQwmAjw.webp","./assets/spicegreen-T_v66Mdq.webp","./assets/sprouts-DmrAA-oC.webp","./assets/squid-D26oMyH-.webp","./assets/stalks-DnkFE5bu.webp","./assets/steak-dje68agu.webp","./assets/strips-CjHBnA1N.webp","./assets/sugar--YN__Sym.webp","./assets/squash-C3cJ3yDu.webp","./assets/tempeh-DAftYb-m.webp","./assets/sweetpotato-BYt5rkva.webp","./assets/tofu-Bom-jYOZ.webp","./assets/tomato-C-fSmUb0.webp","./assets/tuna-OqlvjD87.webp","./assets/vitamins-YFQo9Pv3.webp","./assets/walnut-CJz68mf1.webp","./assets/whey-EN-VTEyn.webp","./assets/vinegar-XrcluzBn.webp","./assets/whitecheese-DhHyKURk.webp","./assets/whitefish-CWg3zUfw.webp","./assets/wine-BXxfnPZF.webp","./assets/yogurt-BT_MqhUs.webp","./assets/zucchini-CRwGdXtt.webp","./assets/babypotato-nCAUY9kN.webp","./assets/banana-C6lQzgFZ.webp","./assets/beet-DPaDay8A.webp","./assets/bread-DqrigNrz.webp","./assets/broccoli-DilT91KL.webp","./assets/brussels-6EjgmYt5.webp","./assets/cabbage-DAHCArky.webp","./assets/can-DY1pBXn7.webp","./assets/carrot-DJxC_bHg.webp","./assets/cauliflower-BH5EACAK.webp","./assets/celery-B_pBeO2h.webp","./assets/chicken-Be0rn__f.webp","./assets/corn-BNdCfZ3k.webp","./assets/cucumber-BcWADdoI.webp","./assets/egg-BCtxPyC_.webp","./assets/fish-De1DlqqH.webp","./assets/eggplant-9hWlDLnE.webp","./assets/fries-p3fSpS33.webp","./assets/ground-Bzbkrqdz.webp","./assets/leek-L3cNYpaK.webp","./assets/mango-Bhad0G2i.webp","./assets/mushroom-Mql60981.webp","./assets/noodles--358SDHO.webp","./assets/onion-CV2bkXxx.webp","./assets/parsnip-iOAOOR45.webp","./assets/pasta-D8CV4msL.webp","./assets/pickles-B0zB7Z9a.webp","./assets/pepper-CoGey0GZ.webp","./assets/pineapple-JimACJ0q.webp","./assets/pork-D-752sH5.webp","./assets/potato-nCGkBRK-.webp","./assets/poultry-PugOGrPm.webp","./assets/radish-9ylNQ6Ui.webp","./assets/redpotato-0hP5pSaO.webp","./assets/flatbread-T6YgaM4j.webp","./assets/scallion-DFdmw967.webp","./assets/redcabbage-B3CAIo8Z.webp","./assets/stalks-BUdupV62.webp","./assets/squash-CJcKn0BD.webp","./assets/steak-CfGq_Hhp.webp","./assets/sweetpotato-Bb9nDJjl.webp","./assets/tofu-BzIQicVQ.webp","./assets/tomato-B_NmtStd.webp","./assets/tuna-BewlG2-F.webp","./assets/whitefish-B5UsO0oD.webp","./assets/zucchini-BCnJ9_Y-.webp","./assets/bag-2KaDOgsL.webp","./assets/alarm-B945_m-t.webp","./assets/bed-eOl3TwDc.webp","./assets/book-C8ENn0SP.webp","./assets/brush-DRHK5E-w.webp","./assets/dish-Ca-wEsG7.webp","./assets/dumbbell-DU4ILurD.webp","./assets/lamp-bu1WtHnq.webp","./assets/mat-B8wr7VxP.webp","./assets/mug-ClflynM9.webp","./assets/note-Cp7SjqEx.webp","./assets/phone-DlzIin1O.webp","./assets/planner-B0uEXJe3.webp","./assets/shaker-Di9PbDHo.webp","./assets/shoe-Cu91omoo.webp","./assets/tube-CL1fxAdH.webp","./assets/shower-x8bQ725Y.webp","./assets/water-C32Yn326.webp","./assets/tidy-BxYE7xSY.webp","./assets/bottle-BdNVAHmR.webp","./assets/fish-DhrsWlEx.webp","./assets/redonion-DoRdOdvO.webp","./assets/back-abductors-Bfz0w-8U.webp","./assets/back-abs-hW-is-ZS.webp","./assets/back-calves-nttSDuAC.webp","./assets/back-glutes-2H3E1ySk.webp","./assets/back-hamstrings-DakyQhof.webp","./assets/back-lats--wVPLM6U.webp","./assets/back-quads-BaI6p9gU.webp","./assets/back-reardelts-Bj_UUGiW.webp","./assets/back-forearms-BeGg6TWD.webp","./assets/back-shoulders-IGHOsw0C.webp","./assets/back-traps-DiFddZ-8.webp","./assets/back-triceps-Sl9ru1w7.webp","./assets/back-obliques-BjabPQ4d.webp","./assets/front-abductors-_6ulsLAx.webp","./assets/back-CmwtLB4H.webp","./assets/front-abs-Dih9h7vN.webp","./assets/front-adductors-DMcHkjuz.webp","./assets/front-biceps-mirarCGc.webp","./assets/front-calves-BGzF7AID.webp","./assets/front-forearms-B5Q86Pyz.webp","./assets/front-chest-CPLcrWlT.webp","./assets/front-obliques-_zbUcBSt.webp","./assets/front-quads-CDJTsKqy.webp","./assets/front-Dy-EhCXN.webp","./assets/back-lowerback-BdNU6IP6.webp","./assets/front-shoulders-DoA3eaYw.webp","./assets/index-E3Ooet9D.css","./assets/index-CwirEtml.js","./assets/BackupPage-DggwvOlX.js","./assets/index-C6xHUsg2.js","./assets/Meals-DQ2cibJe.js","./assets/Progress-BcEAqypn.js","./assets/PlanEditor-DiYOjzAY.js","./assets/Help-CP1vKuqU.js","./assets/grocery-kD3FntEE.js","./assets/mealrecipe-DBnZgfYW.js","./assets/mealdata-BcsJ7hsk.js","./assets/unpack.worker-DIAR9azB.js"]; // every script and style of this version: a page not opened yet works offline too

const scopePath = new URL(self.registration.scope).pathname;
const mine = (url) => !SKIP.some((d) => url.pathname.startsWith(scopePath + d + '/') || url.pathname === scopePath + d);

const kept = () => caches.open(CACHE).then((c) => c.match('./'));
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
/** What a page of the app starts with: its script, its style, its letters. Without them it is a black screen. */
const starts = (html) => [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map((m) => m[1]);
/** The page of this very version, whose files are all kept here. */
const ours = (html) => { const all = starts(html); return all.length > 0 && all.every((u) => SHELL.includes(u)); };

// 'reload': straight from the server. Without it the browser's own older copy could be saved here for good
// (the Magic app kept showing the old hub logo that way, December 2026).
/** Saves this version, the page itself last: what opens without a connection is always one whole version, never a new page whose files did not get here. */
async function fill(again) {
  const c = await caches.open(CACHE);
  await c.addAll(['./favicon.svg', './manifest.webmanifest'].map((u) => new Request(u, { cache: 'reload' })));
  // Their names change with their contents, so a saved one is always right. A picture that fails is fetched when needed.
  const got = await Promise.allSettled(SHELL.map(async (u) => { if (again || !(await c.match(u))) await c.add(again ? new Request(u, { cache: 'reload' }) : u); }));
  if (got.some((g, i) => g.status === 'rejected' && !SHELL[i].endsWith('.webp'))) throw new Error('Not all of it got here');
  const page = await fetch(new Request('./', { cache: 'reload' }));
  if (!page.ok || !ours(await page.clone().text())) throw new Error('The page is of another version');
  await c.put('./', page);
}
self.addEventListener('install', (e) => {
  e.waitUntil(fill()); // one that fails leaves the version before in place, and is tried again the next time the app opens
  self.skipWaiting();
});
// "Get the newest version" (BackupPage.tsx): every file once more, and an answer when they are here.
self.addEventListener('message', (e) => {
  if (e.data === 'fill') e.waitUntil(fill(true).then(() => e.ports[0]?.postMessage(true), () => e.ports[0]?.postMessage(false)));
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

// ---------- the page: the newest, but never waited for in the dark ----------
/**
 * "no-cache" asks the server every time, so an update shows on the next open instead of up to 10 minutes later
 * (GitHub Pages lets browsers reuse the page that long). In a gym the line may hang without ever failing, and the
 * app stayed black for over a minute: after a second and a half without an answer the saved copy opens. A newer
 * version opens once what it starts with is here too, or waits for the next time when that takes over four seconds.
 */
function newest(req) {
  let answered = false;
  const opened = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(async (res) => {
    answered = true;
    if (!res.ok) return (await kept()) ?? res; // the server is having a bad moment
    const c = await caches.open(CACHE), html = await res.clone().text();
    if (ours(html)) c.put('./', res.clone()).catch(() => {}); // the phone may have thrown it away
    else await Promise.all(starts(html).map(async (u) => { if (!(await c.match(u))) await c.add(u).catch((err) => { if (err.name !== 'QuotaExceededError') throw err; }); }));
    return res;
  });
  const late = wait(1500).then(() => answered && wait(2500)).then(kept).then((page) => page ?? opened);
  return { opened, late };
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
  if (req.mode === 'navigate') {
    const page = newest(req);
    e.waitUntil(page.opened.catch(() => {}));
    e.respondWith(Promise.race([page.opened, page.late]).catch(kept));
    return;
  }

  // Scripts and styles: file names change with every build, so cached copies are always right.
  // Icons keep their names: bump CACHE when one changes. (That throws away the saved figures too: never for a change in here alone.)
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
