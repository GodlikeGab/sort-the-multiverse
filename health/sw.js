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
const SHELL = ["./assets/mona-sans-BMVx8nn_.woff2","./assets/zen-old-mincho-CZBFkEMx.woff2","./assets/paper-dyed-DbJJYiU5.webp","./assets/key-lit-iKHKJ8nL.webp","./assets/key-CUrRVMNQ.webp","./assets/paper-OrDU6Tz7.webp","./assets/disc-D2uedN0K.webp","./assets/disc-lit-iM-6rI6Q.webp","./assets/beam-D2xxcJf6.webp","./assets/rule-up--dG_n8ja.webp","./assets/marbled-C9He9dE5.webp","./assets/blot-n7qOunmr.webp","./assets/stroke-BYDObOKY.webp","./assets/ring-D9f1OLNx.webp","./assets/seal-lift-0hw0qNry.webp","./assets/seal-out-Dx5gvyaq.webp","./assets/seal-tick-jZZyiAan.webp","./assets/seal-kaizen-CEd8tH75.webp","./assets/enso-Qqry55e0.webp","./assets/seal-both-B-Jj7FIJ.webp","./assets/dab-DJ5YAk8r.webp","./assets/bead-lit-D7ZFcgsT.webp","./assets/golddust-DRl5UKaR.webp","./assets/gold-DtfhcaGE.webp","./assets/shaft-DwIXyNAF.webp","./assets/upright0-WCut9vIN.webp","./assets/upright1-Ex_0IzM-.webp","./assets/upright2-DnxDoXl0.webp","./assets/mona-sans-ext-CQ1tG6In.woff2","./assets/bead-DbCq_SF2.webp","./assets/bowl-broth-Bf4TvD4A.webp","./assets/bowl-cream-D-kQ_0x4.webp","./assets/bowl-gold-CMWA4fYC.webp","./assets/bowl-grain-Bmn-Q50-.webp","./assets/bowl-leaves-5ayDyuat.webp","./assets/bowl-pasta-D-otAUPu.webp","./assets/bowl-ramen-DGUQSaob.webp","./assets/bowl-red-u8ZVBP8E.webp","./assets/bowl-noodles-Bevf5FFH.webp","./assets/bowl-rice-BE9_thtq.webp","./assets/bowl-DVA5anG7.webp","./assets/dish-Cv3UpU8c.webp","./assets/dais-BB4bYGn9.webp","./assets/clip-B7-HibLG.webp","./assets/edge2.5-BTIf-kT3.webp","./assets/edge25-CgaDs7QQ.webp","./assets/edge10-DgmxZihX.webp","./assets/edge35-qaXmzeL0.webp","./assets/edge45-Bc0z_UuD.webp","./assets/edge5-Dnx8JHqE.webp","./assets/garden-lit-DISNH6Uw.webp","./assets/garden-DMK-9jNB.webp","./assets/grip-7tGG1CB-.webp","./assets/ground-abXjccg2.webp","./assets/hexl-DS9pZgLB.webp","./assets/hexr-DE6wI8ku.webp","./assets/moon-Sp2sHKRm.webp","./assets/nub-Bnhkxh6p.webp","./assets/pin-CHUm5PRJ.webp","./assets/plate10-BN6V8RPs.webp","./assets/plate2.5-nkRqaocP.webp","./assets/plate25-CwS4F8TA.webp","./assets/plate35-CSn7E8-5.webp","./assets/plate45-FKHfXFwF.webp","./assets/plate5-znivxuBx.webp","./assets/rule-DO-QP8_c.webp","./assets/sheet-B6kgxuyo.webp","./assets/slab-lit-Df_mLiOW.webp","./assets/slab-up-DpAJ-VDe.webp","./assets/slab-CD25ZpoL.webp","./assets/sleeve-CsSqY1pg.webp","./assets/sticks-B4dKvORd.webp","./assets/stone0-DY_B-7Fb.webp","./assets/stone1-B170FaRj.webp","./assets/stone2-BtEML-xf.webp","./assets/stone3-CnlkWqVR.webp","./assets/stone4-BB_ri3gE.webp","./assets/stone6-CYCjkaRx.webp","./assets/stone5-Djs1hXNf.webp","./assets/stone7-denoT5AS.webp","./assets/apricot-cMHg1XZf.webp","./assets/artichoke-Cxo0NOtr.webp","./assets/avocado-BEfstsMH.webp","./assets/babypotato-mMVCjQFJ.webp","./assets/baguette-O-zdc242.webp","./assets/bao-C36XDCUj.webp","./assets/banana-_1S1bsDg.webp","./assets/basket-KdFXhHxf.webp","./assets/beans-C53n288Y.webp","./assets/beet-eKreJ9W-.webp","./assets/berries-C4DP7BtT.webp","./assets/bokchoy-DNnpLUGa.webp","./assets/bread-D5AquAJu.webp","./assets/brussels-CZGYVwCB.webp","./assets/beer-D4y3NueA.webp","./assets/broccoli-441yy9do.webp","./assets/bun-euaY3JNX.webp","./assets/cabbage-2mXRwmbG.webp","./assets/butter-eNF6OOsf.webp","./assets/can-5Jc05uWk.webp","./assets/capsule-ChfWCZyJ.webp","./assets/cashew-DghqN1HG.webp","./assets/carrot-2n1z6eBe.webp","./assets/celery-BpXG5nCu.webp","./assets/chicken-Dr-ivKUr.webp","./assets/chili-4kwLCEwn.webp","./assets/cheese-QvwYIjXq.webp","./assets/cauliflower-DgmJK9LB.webp","./assets/chips-BrQAANyF.webp","./assets/chickpeas-C-HBkvP3.webp","./assets/coconut-Cw0V_hw5.webp","./assets/corn-Cw_63V40.webp","./assets/creatine-YVX1SBke.webp","./assets/cucumber-C8raaSAu.webp","./assets/dill-CPDvIkgF.webp","./assets/dressing-BtrULCKZ.webp","./assets/dumpling-CW4hXXFI.webp","./assets/dip-DlpR56i4.webp","./assets/egg-C5teU5-y.webp","./assets/eggplant-B-dzhUNW.webp","./assets/fibre-CrREUb6x.webp","./assets/fish-DKyse_Kh.webp","./assets/flour-gDxYy63N.webp","./assets/flatbread-Bd8ekRjI.webp","./assets/fries-BxHf3BSc.webp","./assets/fennel-Bj_hd94c.webp","./assets/garlic-B413_TbU.webp","./assets/ginger-CgkMhU3A.webp","./assets/grain-j6Y6zHMp.webp","./assets/greenbeans-BKpbVmAz.webp","./assets/greens-LsIkyiAi.webp","./assets/ground-B8iDJ3zG.webp","./assets/herb-BiQQZdf4.webp","./assets/honey-CksENp0E.webp","./assets/hot-BCrVHBKF.webp","./assets/jam-D8b2djWE.webp","./assets/juice-rmoF3Lp2.webp","./assets/kale-xSgAtxmm.webp","./assets/hazelnut-CpxN90Jh.webp","./assets/leek-BUX7jLJP.webp","./assets/lemon-XNehRf-h.webp","./assets/lentils-tiHeIep5.webp","./assets/lemongrass-D5KsUC0P.webp","./assets/lettuce-ht4vQpGa.webp","./assets/lime-CmnujUmq.webp","./assets/mango-CrbfzG2V.webp","./assets/mash-hZn01OA4.webp","./assets/mayo-CfKlxWcD.webp","./assets/milk-i1948HK3.webp","./assets/mint-nRb7M86s.webp","./assets/mushroom-D_q5ru9-.webp","./assets/noodles-CwRLulCk.webp","./assets/muffin-aauU7fax.webp","./assets/nuts-g9APydFV.webp","./assets/oats-CC1XbdRB.webp","./assets/mustard-COxcPRn1.webp","./assets/oil-D_2RUK9b.webp","./assets/onion-ClglRvo6.webp","./assets/orange-DBR3Yj96.webp","./assets/parsley-C-E08dRe.webp","./assets/parsnip-BUZMcw7u.webp","./assets/pasta-ZTgQ7H8x.webp","./assets/peanut-43atPBMU.webp","./assets/pepper-DXp-dxfv.webp","./assets/peanuts-DHfBZG84.webp","./assets/pickles-bQCQm802.webp","./assets/pineapple-BlzFCsMY.webp","./assets/pistachio-BqtiyVZ8.webp","./assets/pod-n6zO498K.webp","./assets/pork-wijKmFRX.webp","./assets/poultry-DnaWIlNa.webp","./assets/radish-BmB0VoEs.webp","./assets/potato-DKBOawLP.webp","./assets/redcabbage-FEPI7-Gl.webp","./assets/reddip-DI91RGKk.webp","./assets/pumpkinseeds-tQe3eA7c.webp","./assets/raisins-BzHOc_X8.webp","./assets/redpotato-C6j1UAfA.webp","./assets/rice-Dx_1yzzm.webp","./assets/sauce-CtVSHMVX.webp","./assets/redonion-BRqZSIoU.webp","./assets/scallion-Cc8k9SsR.webp","./assets/sausage-pdTOS6OY.webp","./assets/scallops-CsAeIVUP.webp","./assets/seeds-DQiQr4-n.webp","./assets/sesame-CUo7d6LY.webp","./assets/shell-CUg9eH_3.webp","./assets/slices-BwkvQqQp.webp","./assets/shrimp-DLZ4e0ul.webp","./assets/smoothie-BGVmLGzQ.webp","./assets/sourcream-ChBq5jZ-.webp","./assets/soy-C8unt5QP.webp","./assets/spicedark-BZ1wF_1K.webp","./assets/spice-Y7jNu0Fo.webp","./assets/spicegreen-BX_4y4j4.webp","./assets/sprouts-BCe64FvO.webp","./assets/spicegold-DrOdlFwP.webp","./assets/squid-r5vKqeMT.webp","./assets/stalks-COPNkKHI.webp","./assets/squash-BJs8b-nu.webp","./assets/strips-BIT-B250.webp","./assets/sugar-Do5D39WS.webp","./assets/steak-CSAO__bz.webp","./assets/sweetpotato-CJsNDn4d.webp","./assets/tofu-DFMwBp_4.webp","./assets/tomato-CnhZ8UmT.webp","./assets/vitamins-Ywp4XNsX.webp","./assets/tuna-DXl7Pl6_.webp","./assets/tempeh-VDL82npH.webp","./assets/vinegar-CBW_lymL.webp","./assets/wedges-D_tLEmdR.webp","./assets/walnut-CgHCRj1Q.webp","./assets/whey-B3c3zGTl.webp","./assets/whitecheese-DYpTDFt_.webp","./assets/wine-BMZfe63z.webp","./assets/whitefish-CeYoszOM.webp","./assets/zucchini--6doC6xm.webp","./assets/yogurt-CuxFkK4L.webp","./assets/ground-BomjzFjk.webp","./assets/poultry-CNCB3eCg.webp","./assets/avocado-DyvMSwWU.webp","./assets/babypotato-Pwx82QlS.webp","./assets/banana-DcA06bpN.webp","./assets/beet-BLd-XRAJ.webp","./assets/bokchoy-9TLS4bea.webp","./assets/bread-CSOS2AuR.webp","./assets/broccoli-BppHd23C.webp","./assets/cabbage-Ry6OyCOT.webp","./assets/can-BgTnSF3c.webp","./assets/brussels-BxNFPRKh.webp","./assets/cauliflower-CdnIHlK4.webp","./assets/carrot-lg55Ibat.webp","./assets/celery-2CVIMfGJ.webp","./assets/chicken-CwoD6Em0.webp","./assets/corn-DktmF32u.webp","./assets/egg-Be3dZvzs.webp","./assets/cucumber-CiGi_OtX.webp","./assets/fish-DxKkT3DR.webp","./assets/eggplant-YW3EXdh2.webp","./assets/fries-Di1neSKv.webp","./assets/greens-Du_gQl_J.webp","./assets/leek-CS7C0NpK.webp","./assets/kale-CRxvK7Gk.webp","./assets/lettuce-BT4C41V8.webp","./assets/mango-Djlqqwlj.webp","./assets/mushroom-25R8IfTe.webp","./assets/noodles-Dh49ufeQ.webp","./assets/onion-BGtatoWN.webp","./assets/parsnip-1lc1hemV.webp","./assets/pasta-1OJ1Aduj.webp","./assets/pepper-BU89d7Xv.webp","./assets/pineapple-BwBdgfwk.webp","./assets/pickles-mK9lV3na.webp","./assets/potato-Dgt4ckJI.webp","./assets/pork-TRTsZFod.webp","./assets/radish-2SGMKAgj.webp","./assets/redcabbage-RAXJ0_Kw.webp","./assets/redonion-Dr6jDQSC.webp","./assets/redpotato-CPrf_Vgr.webp","./assets/scallion-DN6Hj_pa.webp","./assets/shrimp-Bi-OsAz3.webp","./assets/slices-B5tNrds9.webp","./assets/squash-DvvDD8mU.webp","./assets/stalks-C2Olr7Xl.webp","./assets/steak-B7tQndJG.webp","./assets/strips-Hxgxv-aR.webp","./assets/sweetpotato-BXW3lnTC.webp","./assets/tofu-DRS0ykFR.webp","./assets/tomato-CjJhd3fc.webp","./assets/tuna-LDezoGuX.webp","./assets/wedges-psH04j6i.webp","./assets/whitefish-Mi61qi9j.webp","./assets/zucchini-BXgV0NCx.webp","./assets/alarm-BeT_OYCC.webp","./assets/bag-cVaTyJ4j.webp","./assets/bed-DrKKgqqS.webp","./assets/book-BgaT4OIq.webp","./assets/bottle-Cxagm8Mb.webp","./assets/brush-sJQ_4bXm.webp","./assets/dumbbell-7MYtRefY.webp","./assets/dish-C13Vnz2Q.webp","./assets/lamp-DJM0LW0y.webp","./assets/mat-DzO0kJLf.webp","./assets/mug-CyG_dMwC.webp","./assets/note-DXb-x8_h.webp","./assets/phone-DVZCHEFV.webp","./assets/planner-DLvQlPHh.webp","./assets/shaker-Dr87TGKB.webp","./assets/shower-BT9Oh01C.webp","./assets/tidy-QOuQj__7.webp","./assets/shoe-CfFu50db.webp","./assets/tube-CDsRy10c.webp","./assets/water-COX2uEo3.webp","./assets/apple-C4mmi92Y.webp","./assets/olives-kF3_VJML.webp","./assets/back-abs-hW-is-ZS.webp","./assets/back-forearms-BeGg6TWD.webp","./assets/back-glutes-2H3E1ySk.webp","./assets/back-abductors-Bfz0w-8U.webp","./assets/back-calves-nttSDuAC.webp","./assets/back-lats--wVPLM6U.webp","./assets/back-hamstrings-DakyQhof.webp","./assets/back-quads-BaI6p9gU.webp","./assets/back-lowerback-BdNU6IP6.webp","./assets/back-reardelts-Bj_UUGiW.webp","./assets/back-obliques-BjabPQ4d.webp","./assets/back-shoulders-IGHOsw0C.webp","./assets/back-triceps-Sl9ru1w7.webp","./assets/back-CmwtLB4H.webp","./assets/back-traps-DiFddZ-8.webp","./assets/front-abductors-_6ulsLAx.webp","./assets/front-biceps-mirarCGc.webp","./assets/front-calves-BGzF7AID.webp","./assets/front-abs-Dih9h7vN.webp","./assets/front-chest-CPLcrWlT.webp","./assets/front-forearms-B5Q86Pyz.webp","./assets/front-obliques-_zbUcBSt.webp","./assets/front-adductors-DMcHkjuz.webp","./assets/front-quads-CDJTsKqy.webp","./assets/front-Dy-EhCXN.webp","./assets/front-shoulders-DoA3eaYw.webp","./assets/index-_xqtSXSi.css","./assets/index-Dl2LZRFD.js","./assets/BackupPage-CnD26D2A.js","./assets/index-C6xHUsg2.js","./assets/Meals-DMzsE-V7.js","./assets/Progress-Ccwh_vYU.js","./assets/PlanEditor-O7Z4Mxu5.js","./assets/Help-Cw9m0Ol3.js","./assets/grocery-BikZODkJ.js","./assets/mealrecipe-Cky_5HGG.js","./assets/mealdata-BWtcbdwe.js","./assets/unpack.worker-DIAR9azB.js"]; // every script and style of this version: a page not opened yet works offline too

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
