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
const SHELL = ["./assets/mona-sans-BMVx8nn_.woff2","./assets/zen-old-mincho-CZBFkEMx.woff2","./assets/paper-CrPP_Jzx.webp","./assets/key-lit-Bwi55oRH.webp","./assets/key-CucrZv8M.webp","./assets/disc-BwwJZMC6.webp","./assets/beam-BYC9ZXd4.webp","./assets/disc-lit-BJ8kxk26.webp","./assets/stroke-6nvq2uZ0.webp","./assets/seal-lift-DDDczCtl.webp","./assets/seal-out-CN4m60bw.webp","./assets/seal-both-7gABlxdD.webp","./assets/seal-kaizen-DP24TQRY.webp","./assets/seal-tick-5_6GBene.webp","./assets/enso-DJY1vP33.webp","./assets/bead-lit-o550W2fp.webp","./assets/golddust-DRl5UKaR.webp","./assets/shaft-DwIXyNAF.webp","./assets/upright1-DMvzs4Il.webp","./assets/upright2-DZU-Sy34.webp","./assets/upright0-DQZsreZ4.webp","./assets/gold-DtfhcaGE.webp","./assets/mona-sans-ext-CQ1tG6In.woff2","./assets/bead-ApWeOUDe.webp","./assets/bowl-broth-Bf4TvD4A.webp","./assets/bowl-cream-D-kQ_0x4.webp","./assets/bowl-gold-CMWA4fYC.webp","./assets/bowl-leaves-5ayDyuat.webp","./assets/bowl-noodles-Bevf5FFH.webp","./assets/bowl-pasta-D-otAUPu.webp","./assets/bowl-ramen-DGUQSaob.webp","./assets/bowl-red-u8ZVBP8E.webp","./assets/bowl-rice-BE9_thtq.webp","./assets/bowl-Dt9lpGbS.webp","./assets/clip-B7-HibLG.webp","./assets/dais-C5eKmjBU.webp","./assets/dish-CNg0IdUC.webp","./assets/edge10-DgmxZihX.webp","./assets/edge2.5-BTIf-kT3.webp","./assets/edge25-CgaDs7QQ.webp","./assets/edge35-qaXmzeL0.webp","./assets/edge45-Bc0z_UuD.webp","./assets/bowl-grain-Bmn-Q50-.webp","./assets/garden-lit-BqyYtOWD.webp","./assets/edge5-Dnx8JHqE.webp","./assets/garden-pK_lsoPx.webp","./assets/ground-BPWouySa.webp","./assets/hexl-DS9pZgLB.webp","./assets/hexr-DE6wI8ku.webp","./assets/grip-7tGG1CB-.webp","./assets/nub-DQ3H5R5d.webp","./assets/moon-CufCCqfJ.webp","./assets/pin-CHUm5PRJ.webp","./assets/plate10-BN6V8RPs.webp","./assets/plate2.5-nkRqaocP.webp","./assets/plate25-CwS4F8TA.webp","./assets/plate35-CSn7E8-5.webp","./assets/plate45-FKHfXFwF.webp","./assets/plate5-znivxuBx.webp","./assets/ring-DDhWWMJl.webp","./assets/sheet-zEiO75_i.webp","./assets/slab-lit-Df_mLiOW.webp","./assets/slab-up-DpAJ-VDe.webp","./assets/slab-CD25ZpoL.webp","./assets/sleeve-CsSqY1pg.webp","./assets/sticks-B4dKvORd.webp","./assets/stone0-k6FLNTbG.webp","./assets/stone1-Cj9isx3G.webp","./assets/stone2-C9lf5erw.webp","./assets/stone3-DLf9-yEs.webp","./assets/stone4-CnzlJ-n3.webp","./assets/stone5-CdmgIAAF.webp","./assets/stone6-CudHhBfX.webp","./assets/stone7-D9a2vZIw.webp","./assets/apple-BYe1nSRS.webp","./assets/apricot-D9mFR6fX.webp","./assets/artichoke-B3keyQQW.webp","./assets/avocado-CN_icQEy.webp","./assets/babypotato-DxpF8Opa.webp","./assets/baguette-xcn2w2YM.webp","./assets/banana-Dz3LBANM.webp","./assets/bao-BW0jM0K9.webp","./assets/basket-BpQ_UQoK.webp","./assets/beans-B9S81Rgj.webp","./assets/beet-18egcI6-.webp","./assets/berries-CaYwP6Xy.webp","./assets/beer-CRm2bx0L.webp","./assets/bokchoy-BMWD8D-e.webp","./assets/bread-BRmxsywF.webp","./assets/broccoli-DlSzoH6w.webp","./assets/bun-DH0z_74L.webp","./assets/butter-ChOfXj24.webp","./assets/brussels-B0FoGdV4.webp","./assets/cabbage-B_UO2r_P.webp","./assets/carrot-_zKQlgZy.webp","./assets/cashew-KIfAsbxi.webp","./assets/capsule-dmkV2BUx.webp","./assets/can-Dqv5Iw_V.webp","./assets/cauliflower-DYY6RbSY.webp","./assets/celery-COS0thZL.webp","./assets/chickpeas-B3lOTOJi.webp","./assets/cheese-CLUJnTTw.webp","./assets/chips-dEwgEg-r.webp","./assets/coconut-CNCViMF4.webp","./assets/chili-CSh6qAGF.webp","./assets/creatine-byaP6p6x.webp","./assets/cucumber-h70Jh-QE.webp","./assets/dip-thODVf56.webp","./assets/corn-DfXZZFlT.webp","./assets/dill-CeMY-heI.webp","./assets/dressing-Dc1BPB1W.webp","./assets/dumpling-Z8ESkJMx.webp","./assets/egg-DDcygM3J.webp","./assets/eggplant-DUcsUGkH.webp","./assets/fennel-DSkFd50A.webp","./assets/chicken-DhbY8Biu.webp","./assets/fibre-SlvZCMVU.webp","./assets/fish-DhrsWlEx.webp","./assets/flatbread-T6YgaM4j.webp","./assets/flour-Bfoghlc6.webp","./assets/fries-DJrVvSOC.webp","./assets/garlic-CGBvGuYX.webp","./assets/ginger-DMCERDlf.webp","./assets/grain-KCBDqQDZ.webp","./assets/greenbeans-DiLCwfJi.webp","./assets/greens-Dy5PYB2h.webp","./assets/ground-Cvfan-Id.webp","./assets/hazelnut-Chdexupr.webp","./assets/herb-DOeeeQG3.webp","./assets/honey-CO8z-YJg.webp","./assets/hot-CP8Eyex-.webp","./assets/jam-CAtpO4Tb.webp","./assets/juice-dcyUeuii.webp","./assets/leek-DLp8KpYb.webp","./assets/kale-CT-uW1s7.webp","./assets/lemongrass-D0UgOocx.webp","./assets/lemon-Cwt9_EXA.webp","./assets/lentils-3K-RDsvo.webp","./assets/lettuce-DexXKzoN.webp","./assets/mango-o4IseM8W.webp","./assets/lime-CuHc_DY9.webp","./assets/mayo-CwqfxQHd.webp","./assets/mash-DXpD7lrm.webp","./assets/milk-BsE9mHCO.webp","./assets/mint-DJV4Cdi7.webp","./assets/muffin-YLPagaR4.webp","./assets/mushroom-CU9B7Ba5.webp","./assets/mustard-DVEVYuXi.webp","./assets/noodles-Cg6FoQ0a.webp","./assets/oats-Wwp5t4t6.webp","./assets/nuts-C9XELMwJ.webp","./assets/oil-BwmyWjbx.webp","./assets/olives-VIoQxuib.webp","./assets/onion-hMmqFGSI.webp","./assets/orange-D3pbPPnv.webp","./assets/parsley-DSZZHtWK.webp","./assets/pasta-rKOXY1kC.webp","./assets/parsnip-96VUIWYA.webp","./assets/peanut-BCssR4dz.webp","./assets/peanuts-Bskll3SH.webp","./assets/pistachio-2ffcsEkg.webp","./assets/pod-DeT6LvUn.webp","./assets/pork-CEg464Q_.webp","./assets/potato-ljQA0bfb.webp","./assets/poultry-B57q4qZ4.webp","./assets/pumpkinseeds-B2P-oE_T.webp","./assets/radish-DH_lVKq3.webp","./assets/raisins-ClmDaBGN.webp","./assets/redcabbage-CdUX3SV5.webp","./assets/reddip-CQMkfd5Y.webp","./assets/redonion-CWTZl7Me.webp","./assets/redpotato-BwCsvJ3L.webp","./assets/sauce-DSEwTiWz.webp","./assets/sausage-xTCyeXd9.webp","./assets/rice-C8wzWJW-.webp","./assets/pickles-B41I18Yz.webp","./assets/scallion-DaYTIwJW.webp","./assets/seeds-Dx3ikdM5.webp","./assets/scallops-bu_QJqEX.webp","./assets/sesame-DB_bBWNz.webp","./assets/shell-DK_KhVX3.webp","./assets/shrimp-Cz6SerMN.webp","./assets/slices-DtZvuogW.webp","./assets/sourcream-BqgDtJ73.webp","./assets/soy-CwYelZcD.webp","./assets/smoothie-BQZG70bW.webp","./assets/pineapple-CTNoPoOd.webp","./assets/spicedark-BfTMGOZv.webp","./assets/spice-BBdueps-.webp","./assets/spicegreen-T_v66Mdq.webp","./assets/squash-C3cJ3yDu.webp","./assets/sprouts-DmrAA-oC.webp","./assets/spicegold-DGQwmAjw.webp","./assets/squid-D26oMyH-.webp","./assets/stalks-DnkFE5bu.webp","./assets/strips-CjHBnA1N.webp","./assets/steak-dje68agu.webp","./assets/sugar--YN__Sym.webp","./assets/sweetpotato-BYt5rkva.webp","./assets/tempeh-DAftYb-m.webp","./assets/tofu-Bom-jYOZ.webp","./assets/tomato-C-fSmUb0.webp","./assets/tuna-OqlvjD87.webp","./assets/vitamins-YFQo9Pv3.webp","./assets/vinegar-XrcluzBn.webp","./assets/walnut-CJz68mf1.webp","./assets/wedges-BDW4DEhZ.webp","./assets/whitecheese-DhHyKURk.webp","./assets/whey-EN-VTEyn.webp","./assets/whitefish-CWg3zUfw.webp","./assets/wine-BXxfnPZF.webp","./assets/yogurt-BT_MqhUs.webp","./assets/ground--bAyyyOW.webp","./assets/zucchini-CRwGdXtt.webp","./assets/poultry-CMrSVryc.webp","./assets/avocado-BBLwPA0M.webp","./assets/babypotato-Dja6POxv.webp","./assets/banana-dw55i5Bu.webp","./assets/beet-BFocpdiY.webp","./assets/bread-5XISCm7B.webp","./assets/broccoli-B0BYWsJa.webp","./assets/brussels-GsXcHEbZ.webp","./assets/cabbage-BE-xoILL.webp","./assets/can-Cnl-jbUQ.webp","./assets/carrot-Cl_BPNsJ.webp","./assets/cauliflower-sYqdgI3u.webp","./assets/celery-44OmCSaY.webp","./assets/chicken-CfDBniE4.webp","./assets/corn-B9dIlj0L.webp","./assets/cucumber-BXikvMnb.webp","./assets/egg-CgNyE-9t.webp","./assets/eggplant-CujbQAlK.webp","./assets/fries-o9LDVHkd.webp","./assets/fish-5mzv2G3V.webp","./assets/greens-Ba8q4IRT.webp","./assets/ground-GO-DS5nQ.webp","./assets/leek-Cu98U3NY.webp","./assets/mango-Bgow78CA.webp","./assets/mushroom-DywKKmgO.webp","./assets/noodles-D3EErC_Y.webp","./assets/onion-BHTv8Fuu.webp","./assets/pasta-CpwrI22K.webp","./assets/pepper-C4xt_no1.webp","./assets/pickles-C0tHoNrC.webp","./assets/pineapple-BVN13id8.webp","./assets/pork-SUAjGkb_.webp","./assets/potato-C-JMo1B6.webp","./assets/poultry-CpuU78O9.webp","./assets/radish-DkLy-S0x.webp","./assets/redcabbage-lJdqKwHI.webp","./assets/parsnip-B23WssNu.webp","./assets/scallion-dbIHEqYG.webp","./assets/redpotato-BC2WewtW.webp","./assets/slices-B-YIbD7C.webp","./assets/squash-VpCiocQB.webp","./assets/stalks-E0qGqYyk.webp","./assets/steak-Cv1sZT2t.webp","./assets/strips-zMzDuuAz.webp","./assets/sweetpotato-CBIsQJT6.webp","./assets/pepper-BZPMpKu3.webp","./assets/redonion-HI8OhmQ4.webp","./assets/tofu-VD-ORzmC.webp","./assets/tomato-BkNNBGcq.webp","./assets/tuna-DTQhnW0L.webp","./assets/wedges-9DPaFOjF.webp","./assets/zucchini-D3MYneu6.webp","./assets/bag-2KaDOgsL.webp","./assets/bed-eOl3TwDc.webp","./assets/book-C8ENn0SP.webp","./assets/bottle-BdNVAHmR.webp","./assets/brush-DRHK5E-w.webp","./assets/dish-Ca-wEsG7.webp","./assets/whitefish-Do0mtHgI.webp","./assets/dumbbell-DU4ILurD.webp","./assets/lamp-bu1WtHnq.webp","./assets/mat-B8wr7VxP.webp","./assets/phone-DlzIin1O.webp","./assets/mug-ClflynM9.webp","./assets/note-Cp7SjqEx.webp","./assets/shaker-Di9PbDHo.webp","./assets/shoe-Cu91omoo.webp","./assets/planner-B0uEXJe3.webp","./assets/tidy-BxYE7xSY.webp","./assets/shower-x8bQ725Y.webp","./assets/tube-CL1fxAdH.webp","./assets/water-BpShYhDG.webp","./assets/alarm-B945_m-t.webp","./assets/back-abs-hW-is-ZS.webp","./assets/back-calves-nttSDuAC.webp","./assets/back-abductors-Bfz0w-8U.webp","./assets/back-hamstrings-DakyQhof.webp","./assets/back-forearms-BeGg6TWD.webp","./assets/back-glutes-2H3E1ySk.webp","./assets/back-lats--wVPLM6U.webp","./assets/back-lowerback-BdNU6IP6.webp","./assets/back-obliques-BjabPQ4d.webp","./assets/back-quads-BaI6p9gU.webp","./assets/back-reardelts-Bj_UUGiW.webp","./assets/back-shoulders-IGHOsw0C.webp","./assets/back-traps-DiFddZ-8.webp","./assets/back-CmwtLB4H.webp","./assets/back-triceps-Sl9ru1w7.webp","./assets/front-abductors-_6ulsLAx.webp","./assets/front-adductors-DMcHkjuz.webp","./assets/front-calves-BGzF7AID.webp","./assets/front-abs-Dih9h7vN.webp","./assets/front-biceps-mirarCGc.webp","./assets/front-forearms-B5Q86Pyz.webp","./assets/front-shoulders-DoA3eaYw.webp","./assets/front-obliques-_zbUcBSt.webp","./assets/front-quads-CDJTsKqy.webp","./assets/front-chest-CPLcrWlT.webp","./assets/front-Dy-EhCXN.webp","./assets/index-N8Cx7Xgl.css","./assets/index-DGIO1g0W.js","./assets/BackupPage-BPjf-ILt.js","./assets/index-C6xHUsg2.js","./assets/Meals-Dh9p9ACW.js","./assets/Progress-DaZ09Q0j.js","./assets/PlanEditor-D05tgtEL.js","./assets/Help--2F_duxo.js","./assets/grocery-B_6aGWR8.js","./assets/mealrecipe--9PdCWpA.js","./assets/mealdata-CpPHkae6.js","./assets/unpack.worker-DIAR9azB.js"]; // every script and style of this version: a page not opened yet works offline too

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
      .then(() => tidy().catch(() => {})) // a full phone: the next time
      .then(() => self.clients.claim()),
  );
});

/**
 * Files of older versions go two weeks after they were replaced: a page still open may be using them. When that was is
 * written down here; the day they were downloaded says nothing, a version in use for a month would go the moment the next one comes.
 */
async function tidy() {
  if (!SHELL.length) return;
  const c = await caches.open(CACHE), now = new Set(SHELL.map((u) => new URL(u, self.registration.scope).href));
  const was = (await c.match('./replaced.json').then((r) => r?.json()).catch(() => null)) ?? {}, since = {};
  for (const req of await c.keys()) {
    if (!/\/assets\/[^/]+$/.test(req.url) || now.has(req.url)) continue; // scripts, styles, fonts and the pictures that came with them
    const at = was[req.url] ?? Date.now();
    if (Date.now() - at > 14 * 86400_000) await c.delete(req); else since[req.url] = at;
  }
  await c.put('./replaced.json', new Response(JSON.stringify(since)));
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
    caches.match(req, { ignoreVary: true }).then( // whoever asks: a picture a style sheet cuts with (mask) comes with the name of the site, and some servers answer that apart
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
