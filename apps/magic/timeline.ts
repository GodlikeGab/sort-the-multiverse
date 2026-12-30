/**
 * The timeline of a year: every set and every Secret Lair sale on its day, with a question mark where
 * something is only announced, or not even that.
 *
 * - Sets: Scryfall's list (`allSets`), as soon as it knows one. Before that, what Wizards announced.
 * - Secret Lair: `wizards.json` (written by `scripts/drops.mjs`), and every sale told since then, read from
 *   Wizards' announcements through the relay. When that is out of reach, what is known stands.
 */
import { localDay } from '../../shared/day';
import { get, put } from '../../shared/db';
import { relayText } from '../../shared/relay';
import { cached } from './news';
import { fetchAny, isRealCard, toCard } from './scryfall';
import type { SetFact } from './search';
import { comingSoon, lairLeads, plainName, readSale, setsAhead, type Ahead } from './wizards';

const HOUR = 3600_000, SITE = 'https://magic.wizards.com/en';
/** A card of a drop: a printing by its number (`sld` unless it says another set), or only a name. */
export interface DropCard { num?: string; name?: string; as?: string; face?: string }
export interface Drop { name: string; cards: DropCard[]; usd?: number; foil?: number }
export interface Sale { slug: string; date: string; title: string; drops: Drop[]; /** Read from Wizards' article just now: its address. */ live?: boolean }
interface Known { ahead: Ahead[]; sales: Sale[] }

/**
 * Sets there will be, without a name yet. Wizards on 2027: "three Magic Multiverse sets and three Universes
 * Beyond sets, alternating between the two" (July 17, 2026). A place is taken once a set stands between its days.
 */
export const OPEN: { from: string; to: string; when: string; note: string }[] = [
  { from: '2027-07-01', to: '2027-09-15', when: 'Summer', note: 'Universes Beyond' },
  { from: '2027-10-20', to: '2027-12-31', when: 'Late fall', note: 'Universes Beyond' },
];

type Line = [slug: string, date: string, title: string, drops: [name: string, cards: string, usd?: number, foil?: number][]];
const cardsOf = (s: string): DropCard[] => (s.startsWith('=') ? s.split('|').map((n) => ({ name: n.slice(1) })) : s.split(',').map((num) => ({ num })));
/** What came with the app. */
export async function known(): Promise<Known> {
  const d = (await import('./wizards.json')).default as unknown as { ahead: [string, string][]; sales: Line[] };
  return {
    ahead: d.ahead.map(([date, name]) => ({ date, name })),
    sales: d.sales.map(([slug, date, title, drops]) => ({ slug, date, title, drops: drops.map(([name, cards, usd, foil]) => ({ name, cards: cardsOf(cards), ...(usd ? { usd } : {}), ...(foil ? { foil } : {}) })) })),
  };
}

/** What Wizards told since the app was made, over what came with it. Never fails: without a connection it is what is known. */
export async function told(sets: SetFact[], force = false): Promise<Known> {
  const base = await known();
  const now = await cached<Known>('wizards', 12 * HOUR, async () => {
    const html = await relayText(`${SITE}/news/announcements`, 'html', true), sales: Sale[] = [];
    const have = new Set(base.sales.map((s) => s.slug));
    for (const l of lairLeads(html).filter((x) => !have.has(x.slug)).slice(0, 6)) {
      const id = `sale:${l.slug}`, kept = await get<{ at: string; data: Sale }>('cache:magic', id);
      // An article is asked for again until its sale has begun: the pictures come one after the other.
      if (kept && (kept.data.date < kept.at.slice(0, 10) || Date.now() - Date.parse(kept.at) < 24 * HOUR)) { sales.push(kept.data); continue; }
      const x = readSale(await relayText(`${SITE}/news/${l.kind}/${l.slug}`, 'html').catch(() => ''), l.slug);
      if (!x) { if (kept) sales.push(kept.data); continue; }
      const sale: Sale = { slug: x.slug, date: x.date, title: x.title, live: true, drops: x.drops.map((d) => ({ name: d.name, cards: d.cards.map(({ name, as, face }) => ({ name, ...(as ? { as } : {}), ...(face ? { face } : {}) })), ...(d.usd ? { usd: d.usd } : {}), ...(d.foil ? { foil: d.foil } : {}) })) };
      await put('cache:magic', { id, at: new Date().toISOString(), data: sale });
      sales.push(sale);
    }
    // A name in their menu nobody here has heard of: only then their long page of products is read.
    const heard = new Set([...base.ahead.map((a) => plainName(a.name)), ...sets.map((s) => plainName(s.name))]);
    const ahead = comingSoon(html).some((n) => !heard.has(plainName(n))) ? await cached('wizards-ahead', 72 * HOUR, async () => setsAhead(await relayText(`${SITE}/products`, 'html')).slice(0, 12)).catch(() => []) : [];
    return { ahead, sales };
  }, force).catch(() => ({ ahead: [], sales: [] }) as Known);
  const have = new Set(base.sales.map((s) => s.slug)), named = new Set(now.ahead.map((a) => plainName(a.name)));
  return { ahead: [...now.ahead, ...base.ahead.filter((a) => !named.has(plainName(a.name)))], sales: [...now.sales.filter((s) => !have.has(s.slug)), ...base.sales] };
}

/* ---------- the year ---------- */

export interface Stop {
  key: string; kind: 'set' | 'sale' | 'open'; /** The day, or for something without one the day it is sorted by. */ date: string; /** Instead of a day. */ when?: string;
  name: string; note?: string; icon?: string | null; to?: string;
}
/** Sets worth a place of their own. What comes out with a larger set, on its day, is part of that one. */
const MAIN = new Set(['expansion', 'core', 'masters', 'draft_innovation', 'funny', 'commander', 'starter', 'box', 'duel_deck', 'from_the_vault', 'spellbook', 'premium_deck', 'arsenal', 'eternal', 'planechase', 'archenemy']);
const large = (s: SetFact) => s.type === 'expansion' || s.type === 'core';
export function mainSets(sets: SetFact[]): SetFact[] {
  const by = new Map(sets.map((s) => [s.code, s]));
  return sets.filter((s) => MAIN.has(s.type) && !s.digital && s.date && s.code !== 'sld' && !(s.parent && by.get(s.parent)?.date === s.date));
}
/** The parts of a set that hold cards to play with: itself, its Commander decks, its bonus sheet. */
export const partsOf = (sets: SetFact[], code: string): SetFact[] => {
  const kin = (c: string): SetFact[] => sets.filter((s) => s.parent === c && !s.digital && s.cards > 0 && !['token', 'memorabilia', 'promo', 'minigame', 'alchemy'].includes(s.type));
  const own = sets.find((s) => s.code === code);
  return own ? [own, ...kin(code).sort((a, b) => b.cards - a.cards)] : [];
};

const near = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) < 5 * 24 * HOUR;
/** Everything in a year, in the order it comes. `counts`: different cards revealed of a coming set. */
export function stopsOf(year: number, sets: SetFact[], w: Known, today: string, counts: Map<string, number> = new Map()): Stop[] {
  const inYear = (d: string) => d.startsWith(`${year}-`), main = mainSets(sets), out: Stop[] = [];
  for (const s of main.filter((x) => inYear(x.date))) {
    const n = counts.get(s.code);
    out.push({ key: s.code, kind: 'set', date: s.date, name: s.name, icon: s.icon, to: `/magic/news/set/${s.code}`, ...(s.date > today && n ? { note: `${n} card${n === 1 ? '' : 's'} revealed` } : {}) });
  }
  for (const a of w.ahead.filter((x) => inYear(x.date))) {
    if (sets.some((s) => plainName(s.name) === plainName(a.name)) || main.some((s) => large(s) && near(s.date, a.date))) continue;
    out.push({ key: a.name, kind: 'set', date: a.date, name: a.name, note: 'No cards yet' });
  }
  for (const o of OPEN.filter((x) => inYear(x.from) && x.to >= today)) {
    const taken = (d: string) => d >= o.from && d <= o.to;
    if (main.some((s) => large(s) && taken(s.date)) || w.ahead.some((a) => taken(a.date))) continue;
    out.push({ key: o.from, kind: 'open', date: o.from, when: o.when, name: 'Unannounced', note: o.note });
  }
  for (const s of w.sales.filter((x) => inYear(x.date))) out.push({ key: s.slug, kind: 'sale', date: s.date, name: s.title, to: `/magic/news/drop/${s.slug}`, note: s.drops.length > 1 ? `${s.drops.length} drops` : undefined });
  return out.sort((a, b) => a.date.localeCompare(b.date) || (a.kind === 'set' ? 0 : 1) - (b.kind === 'set' ? 0 : 1) || a.name.localeCompare(b.name));
}
/** The year to open on: the one of whatever comes next. */
export const yearNow = (sets: SetFact[], w: Known, today: string) => Number(([...mainSets(sets).filter(large).map((s) => s.date), ...w.ahead.map((a) => a.date), ...w.sales.map((s) => s.date)].filter((d) => d >= today).sort()[0] ?? today).slice(0, 4));

/* ---------- the cards of a sale ---------- */

/** A card as Scryfall has it, or only what Wizards show of it. */
export interface Shown { raw?: any; name: string; as?: string; face?: string }
const front = (n: string) => plainName(n.split(' // ')[0]);
/** Every card of a sale, drop by drop: its own printing where there is one yet, else Wizards' picture, else the card as it was before. */
export function saleCards(s: Sale): Promise<Shown[][]> {
  return cached(`sale-cards:${s.slug}`, s.live ? 6 * HOUR : 24 * HOUR, async () => {
    const all = s.drops.flatMap((d) => d.cards), at = (n: string) => { const [a, b] = n.split(':'); return b ? { set: a, collector_number: b } : { set: 'sld', collector_number: a }; };
    const key = (o: { set: string; collector_number: string }) => `${o.set} ${o.collector_number}`, nums = all.filter((c) => c.num).map((c) => at(c.num!));
    // The list calls the front of a card with two sides 12a; Scryfall calls the card 12.
    const got = new Map((nums.length ? await fetchAny([...nums, ...nums.filter((n) => /\da$/.test(n.collector_number)).map((n) => ({ ...n, collector_number: n.collector_number.slice(0, -1) }))]) : []).map((c) => [key(c), c]));
    const names = [...new Set(all.filter((c) => c.name).map((c) => c.name!))], lair = new Map<string, any>(), any = new Map<string, any>();
    if (names.length) {
      const since = localDay(new Date(Date.parse(`${s.date}T12:00`) - 30 * 24 * HOUR));
      for (const c of await fetchAny(names.map((name) => ({ name, set: 'sld' })))) if (c.released_at >= since) lair.set(front(c.name), c);
      for (const c of await fetchAny(names.map((name) => ({ name })))) any.set(front(c.name), c);
    }
    return s.drops.map((d) => d.cards.map((c): Shown | null => {
      if (c.num) { const n = at(c.num), raw = got.get(key(n)) ?? got.get(key({ ...n, collector_number: n.collector_number.replace(/a$/, '') })); return raw ? { raw, name: raw.name } : null; }
      const own = lair.get(front(c.name!)), old = any.get(front(c.name!));
      return { name: c.name!, as: c.as, ...(own && toCard(own).images.normal ? { raw: own } : own ? { raw: own, face: c.face } : { ...(old && isRealCard(old) ? { raw: old } : {}), face: c.face }) };
    }).filter((x): x is Shown => !!x).filter((x, i, xs) => !x.raw || xs.findIndex((y) => y.raw?.id === x.raw.id) === i));
  }, false, true);
}
export const faceOf = (x: Shown) => x.face ?? (x.raw ? toCard(x.raw).images.normal : null);
