/**
 * Scryfall API client, running in the browser.
 *
 * Follows https://scryfall.com/docs/api: an Accept header on every request and
 * one queue that keeps ~100 ms between requests. (Browsers set the User-Agent
 * themselves; pages are not allowed to change it.)
 */
import type { Card, PrintingPick } from './api';

const BASE = 'https://api.scryfall.com';
const MIN_GAP_MS = 110;

export class ScryfallError extends Error {
  constructor(public status: number, message: string, public warnings: string[] = []) {
    super(message);
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let chain: Promise<unknown> = Promise.resolve();
let lastAt = 0;
const PATIENCE = 45_000; // an answer that never comes would hold up everything asked after it
const unreached = () => new ScryfallError(0, 'Could not reach Scryfall. Check your internet connection.');

function schedule<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(async () => {
    const wait = lastAt + MIN_GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    try {
      return await fn();
    } finally {
      lastAt = Date.now();
    }
  });
  chain = run.catch(() => {});
  return run;
}

export function getJson(url: string): Promise<any> {
  return schedule(async () => {
    for (let attempt = 0; ; attempt++) {
      let res: Response;
      try {
        res = await fetch(url, { headers: { Accept: 'application/json;q=0.9,*/*;q=0.8' }, signal: AbortSignal.timeout(PATIENCE) });
      } catch { throw unreached(); }
      if (res.status === 429 && attempt < 3) {
        await sleep(1500 * (attempt + 1));
        continue;
      }
      // An answer that broke off halfway is no answer: taken for an empty one, it would end a download with cards missing.
      const body: any = await res.json().catch(() => { if (res.ok) throw unreached(); return {}; });
      if (!res.ok) {
        throw new ScryfallError(
          res.status,
          body?.details || `Scryfall returned HTTP ${res.status}`,
          body?.warnings ?? [],
        );
      }
      return body;
    }
  });
}

export interface SearchPage {
  total: number;
  cards: any[];
  next: string | null;
  warnings: string[];
}

const ORDERS = new Set(['name', 'cmc', 'color', 'set', 'edhrec']); // edhrec: commander picker suggestions only
function searchUrl(query: string, sort: string) {
  const p = new URLSearchParams({ q: query, unique: 'cards', order: ORDERS.has(sort) ? sort : 'name' });
  return `${BASE}/cards/search?${p}`;
}

/** One page of /cards/search. "No cards found" (404) is an empty result, not an error. */
export async function searchPage(url: string): Promise<SearchPage> {
  try {
    const body = await getJson(url);
    return {
      total: body.total_cards ?? body.data?.length ?? 0,
      cards: body.data ?? [],
      next: body.has_more ? body.next_page : null,
      warnings: body.warnings ?? [],
    };
  } catch (err) {
    if (err instanceof ScryfallError && err.status === 404) {
      return { total: 0, cards: [], next: null, warnings: err.warnings };
    }
    throw err;
  }
}

export const searchFirstPage = (query: string, sort = 'name') => searchPage(searchUrl(query, sort));

/** One page of many. A connection lost for a moment (a lift, a tunnel) does not throw away the pages before it. */
async function stubborn(url: string): Promise<SearchPage> {
  for (let again = 1; ; again++) {
    try { return await searchPage(url); } catch (e) {
      if (!(e instanceof ScryfallError) || (e.status > 0 && e.status < 500) || again > 2 || !navigator.onLine) throw e;
      await sleep(1200 * again);
    }
  }
}

/** Fetches every page of a search. */
export async function searchAll(
  query: string,
  sort: string,
  onProgress: (fetched: number, total: number) => void,
): Promise<any[]> {
  const all: any[] = [];
  let url: string | null = searchUrl(query, sort);
  while (url) {
    const page: SearchPage = await stubborn(url);
    all.push(...page.cards);
    onProgress(all.length, page.total);
    url = page.next;
  }
  return all;
}

const num = (v: unknown) => (v == null || v === '' ? null : Number(v));

/** Scryfall card object → the compact card this app stores. Handles double-faced cards. */
export function toCard(c: any): Card {
  const faces: any[] | undefined = c.card_faces;
  const first = faces?.[0] ?? {};
  // Single-image cards (incl. split/adventure) have top-level image_uris;
  // true double-faced cards have them per face.
  const front = c.image_uris ?? first.image_uris ?? {};
  const back = !c.image_uris ? faces?.[1]?.image_uris : undefined;
  return {
    id: c.oracle_id ?? first.oracle_id ?? c.id,
    name: c.name,
    manaCost: c.mana_cost || (faces ?? []).map((f) => f.mana_cost).filter(Boolean).join(' // ') || null,
    cmc: c.cmc ?? 0,
    colors: c.colors ?? [...new Set((faces ?? []).flatMap((f) => f.colors ?? []))],
    colorIdentity: c.color_identity ?? [],
    typeLine: c.type_line ?? (faces ?? []).map((f) => f.type_line).join(' // '),
    oracleText:
      c.oracle_text ?? (faces ?? []).map((f) => f.oracle_text ?? '').filter(Boolean).join('\n//\n'),
    power: c.power ?? first.power ?? null,
    toughness: c.toughness ?? first.toughness ?? null,
    loyalty: c.loyalty ?? first.loyalty ?? null,
    rarity: c.rarity ?? null,
    setName: c.set_name ?? null,
    prices: { usd: num(c.prices?.usd ?? c.prices?.usd_foil), eur: num(c.prices?.eur ?? c.prices?.eur_foil) },
    edhrecRank: c.edhrec_rank ?? null,
    images: { normal: front.normal ?? null, large: front.large ?? front.normal ?? null, artCrop: front.art_crop ?? null },
    backImages: back ? { normal: back.normal ?? null, large: back.large ?? back.normal ?? null } : null,
    faces: faces
      ? faces.map((f) => ({
          name: f.name,
          manaCost: f.mana_cost || null,
          typeLine: f.type_line ?? null,
          oracleText: f.oracle_text ?? null,
          power: f.power ?? null,
          toughness: f.toughness ?? null,
          loyalty: f.loyalty ?? null,
        }))
      : null,
    scryfallUri: c.scryfall_uri ?? null,
  };
}

export type Asked = { oracle_id: string } | { id: string } | { name: string; set?: string } | { set: string; collector_number: string };
/** Up to 75 cards at once, by whatever names them; those Scryfall does not know are missing from the answer. */
function collection(identifiers: Asked[]): Promise<any[]> {
  return schedule(async () => {
    for (let attempt = 0; ; attempt++) {
      let res: Response;
      try {
        res = await fetch(`${BASE}/cards/collection`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json;q=0.9,*/*;q=0.8' },
          body: JSON.stringify({ identifiers }),
          signal: AbortSignal.timeout(PATIENCE),
        });
      } catch { throw unreached(); }
      if (res.status === 429 && attempt < 3) { await sleep(1500 * (attempt + 1)); continue; }
      if (!res.ok) throw new ScryfallError(res.status, `Scryfall returned HTTP ${res.status}`);
      return (await res.json().catch(() => { throw unreached(); })).data ?? [];
    }
  });
}
/** Any number of them, 75 at a time. */
export async function fetchAny(asked: Asked[]): Promise<any[]> {
  const out: any[] = [];
  for (let i = 0; i < asked.length; i += 75) out.push(...await collection(asked.slice(i, i + 75)));
  return out;
}

/**
 * Fetches cards by oracle id, and hands each batch over as it comes. Ids Scryfall no longer knows are
 * simply missing from it.
 */
export async function fetchByOracleIds(ids: string[], keep: (cards: Card[], asked: string[]) => Promise<void>): Promise<void> {
  for (let i = 0; i < ids.length; i += 75) {
    const chunk = ids.slice(i, i + 75);
    await keep((await collection(chunk.map((id) => ({ oracle_id: id })))).map(toCard), chunk);
  }
}

const EXTRA_LAYOUTS = new Set(['token', 'double_faced_token', 'emblem', 'art_series', 'planar', 'scheme', 'vanguard']);
const EXTRA_SET_TYPES = new Set(['token', 'memorabilia', 'minigame']);
/** Type lines of things that are not cards you can put in a deck. */
const NON_CARD_TYPE = /^(Token|Card|Emblem)\b/;

/**
 * False for tokens, emblems, art cards, pack inserts and similar "extras".
 * Scryfall hides those from searches by default, but not when the search names a
 * card id, which every commander project does, so they are filtered here as well.
 */
export function isRealCard(c: any): boolean {
  if (EXTRA_LAYOUTS.has(c.layout) || NON_CARD_TYPE.test(c.type_line ?? '')) return false;
  const legalSomewhere = Object.values(c.legalities ?? {}).some((v) => v !== 'not_legal');
  return legalSomewhere || !EXTRA_SET_TYPES.has(c.set_type);
}

/** The same test for a card already stored by this app, which only has its type line. */
export const isRealStoredCard = (typeLine: string | null | undefined) => !NON_CARD_TYPE.test(typeLine ?? '');

// ---------- printings (the final printing-picker round) ----------

/** One printing of a card, as the printing picker shows it. */
export interface Printing {
  scryfallId: string;
  set: string; // set code, e.g. "mh3"
  setName: string;
  number: string; // collector number
  released: string;
  image: string | null;
  artCrop: string | null; // the illustration alone, for project art
  labels: string[]; // treatments: Borderless, Showcase, Foil only, …
  finishes: string[]; // nonfoil, foil, etched
  back: string | null; // its other side, for a card with two
  prices: Prices;
}
/** Market prices in US dollars; null where there is none. */
export interface Prices { usd: number | null; usdFoil: number | null; usdEtched: number | null }
export const pricesIn = (c: any): Prices => ({ usd: num(c.prices?.usd), usdFoil: num(c.prices?.usd_foil), usdEtched: num(c.prices?.usd_etched) });

const PROMO_LABELS: Record<string, string> = {
  serialized: 'Serialized', galaxyfoil: 'Galaxy foil', surgefoil: 'Surge foil', textured: 'Textured foil',
  confettifoil: 'Confetti foil', halofoil: 'Halo foil', gilded: 'Gilded foil', neonink: 'Neon ink',
  rainbowfoil: 'Rainbow foil', oilslick: 'Oil slick foil', doublerainbow: 'Double rainbow foil',
  raisedfoil: 'Raised foil', fracturefoil: 'Fracture foil', manafoil: 'Mana foil', ripplefoil: 'Ripple foil',
  stepandcompleat: 'Step-and-compleat foil', firstplacefoil: 'First place foil', invisibleink: 'Invisible ink',
  dossierfoil: 'Dossier foil', silverfoil: 'Silver foil', embossed: 'Embossed', headliner: 'Headliner',
  prerelease: 'Prerelease stamp', promopack: 'Promo pack', datestamped: 'Date stamp', buyabox: 'Buy-a-box',
  bundle: 'Bundle promo', boxtopper: 'Box topper', judgegift: 'Judge promo', fnm: 'FNM promo', setpromo: 'Set promo',
};

/** Human labels for what makes a printing look different. */
function treatmentLabels(c: any): string[] {
  const l: string[] = [];
  const fe: string[] = c.frame_effects ?? [];
  if (c.border_color === 'borderless') l.push('Borderless');
  if (fe.includes('showcase')) l.push('Showcase');
  if (fe.includes('extendedart')) l.push('Extended art');
  if (c.full_art) l.push('Full art');
  if (c.textless) l.push('Textless');
  if (c.frame === '1993' || c.frame === '1997') l.push('Old frame');
  if (c.frame === 'future') l.push('Future frame');
  if (c.set_type === 'masterpiece') l.push('Masterpiece');
  for (const p of c.promo_types ?? []) if (PROMO_LABELS[p]) l.push(PROMO_LABELS[p]);
  const fin: string[] = c.finishes ?? [];
  if (!fin.includes('nonfoil')) l.push(fin.includes('etched') && !fin.includes('foil') ? 'Etched only' : 'Foil only');
  if (c.promo && l.length === 0) l.push('Promo');
  return [...new Set(l)];
}

/** Labels in one line: a capital on the first only, and no label broken over two lines. */
export const labelLine = (labels: string[]) => labels.map((l, i) => (i && !/^[A-Z]{2}/.test(l) ? l[0].toLowerCase() + l.slice(1) : l).replace(/ /g, '\u00a0')).join(', ');

export function toPrinting(c: any): Printing {
  const img = c.image_uris ?? c.card_faces?.[0]?.image_uris ?? {};
  return {
    scryfallId: c.id, set: c.set, setName: c.set_name, number: c.collector_number, released: c.released_at,
    image: img.normal ?? img.small ?? null, artCrop: img.art_crop ?? null, labels: treatmentLabels(c), finishes: c.finishes ?? [],
    back: c.image_uris ? null : c.card_faces?.[1]?.image_uris?.normal ?? null, prices: pricesIn(c),
  };
}
/** A printing becomes a pick; one that only comes in foil is foil, and one that never does is not. */
export const toPick = (pr: Printing, foil: boolean): PrintingPick => ({
  scryfallId: pr.scryfallId, set: pr.set, setName: pr.setName, number: pr.number, image: pr.image,
  labels: pr.labels, finishes: pr.finishes, foil: !pr.finishes.includes('nonfoil') || (foil && pr.finishes.some((f) => f !== 'nonfoil')),
});

/** Every paper printing of a card (all arts, variants and treatments), newest first. */
export async function fetchPrintings(oracleId: string): Promise<Printing[]> {
  const p = new URLSearchParams({
    q: `oracleid:${oracleId} game:paper`, unique: 'prints', include_variations: 'true', order: 'released', dir: 'desc',
  });
  const out: Printing[] = [];
  let url: string | null = `${BASE}/cards/search?${p}`;
  while (url) {
    const page: SearchPage = await stubborn(url);
    for (const c of page.cards) if (!c.oversized && !c.digital) out.push(toPrinting(c));
    url = page.next;
  }
  return out;
}

/** Current prices for specific printings, by Scryfall printing id. */
export const fetchPricesById = async (ids: string[]) => new Map<string, Prices>((await fetchAny(ids.map((id) => ({ id })))).map((c) => [c.id, pricesIn(c)]));

/** The card Scryfall finds for a (possibly approximate) name, for choosing project art. */
export async function namedCard(name: string): Promise<{ oracleId: string; name: string } | null> {
  try {
    const c = await getJson(`${BASE}/cards/named?fuzzy=${encodeURIComponent(name)}`);
    const oracleId = c.oracle_id ?? c.card_faces?.[0]?.oracle_id;
    return oracleId ? { oracleId, name: c.name } : null;
  } catch {
    return null;
  }
}
