/**
 * What EDHREC knows of a commander: the cards its decks play, how many of them do (`inDecks` of the `of`
 * that could), and how much more this deck plays a card than others of its colors (`synergy`, `lift`). Its
 * pages are read straight from the browser, by the name of a commander or a theme and nothing else, and
 * kept for half a day.
 *
 * Only for the Blueprint and the Apprentice (pages/Blueprint.tsx, pages/Apprentice.tsx), where one asks for
 * it. **None of it ever comes near a card to swipe** (CLAUDE.md; a test reads the pages for it).
 */
import { get, put } from '../../shared/db';

const ROOT = 'https://json.edhrec.com/pages/', COL = 'cache:magic', FOR = 12 * 3600_000, LONG = 7 * 86400_000;

/** A card of theirs: `id` is a printing at Scryfall. */
export interface Rec { id: string; name: string; inDecks: number; of: number; synergy: number | null; lift: number | null; trend: number | null }
export interface Drawer { tag: string; name: string; cards: Rec[] }
export interface Theme { slug: string; name: string; n: number }
export interface Plan { /** How many decks it was made from; themes that are not one commander's do not say. */ decks: number | null; themes: Theme[]; drawers: Drawer[]; /** How many of each type the usual deck has. */ usual: Record<string, number> }

/** A name as it stands in their addresses: `Minsc & Boo, Timeless Heroes` is `minsc-boo-timeless-heroes`. */
export const slugOf = (name: string) => name.split(' // ')[0].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/æ/g, 'ae').replace(/['’".:]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const frontOf = (name: string) => name.split(' // ')[0];

const COLORS: Record<string, string> = {
  '': 'colorless', W: 'mono-white', U: 'mono-blue', B: 'mono-black', R: 'mono-red', G: 'mono-green',
  WU: 'azorius', UB: 'dimir', BR: 'rakdos', RG: 'gruul', WG: 'selesnya', WB: 'orzhov', UR: 'izzet', BG: 'golgari', WR: 'boros', UG: 'simic',
  WUB: 'esper', UBR: 'grixis', BRG: 'jund', WRG: 'naya', WUG: 'bant', WBG: 'abzan', WUR: 'jeskai', UBG: 'sultai', WBR: 'mardu', URG: 'temur',
  WUBR: 'yore-tiller', UBRG: 'glint-eye', WBRG: 'dune-brood', WURG: 'ink-treader', WUBG: 'witch-maw', WUBRG: 'five-color',
};
/** Their word for a set of colors. */
export const colorsOf = (colors: string[]) => COLORS['WUBRG'.split('').filter((c) => colors.includes(c)).join('')];

const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : null);
/** Their page as we keep it: only what is shown. */
export function planIn(raw: any): Plan {
  const d = raw?.container?.json_dict ?? {};
  const themes = (raw?.panels?.taglinks ?? []).flatMap((t: any): Theme[] => (t?.slug && t.value ? [{ slug: String(t.slug), name: String(t.value), n: num(t.count) ?? 0 }] : []));
  const drawers = (d.cardlists ?? []).flatMap((l: any): Drawer[] => {
    if (/commanders$/.test(l?.tag ?? '')) return []; // whom others chose for it
    const cards = (l?.cardviews ?? []).flatMap((c: any): Rec[] => (c?.id && c.name && !c.cards ? [{ id: c.id, name: c.name, inDecks: num(c.num_decks) ?? 0, of: num(c.potential_decks) ?? 0, synergy: num(c.synergy), lift: num(c.lift), trend: num(c.trend_zscore) }] : []));
    return cards.length ? [{ tag: l.tag, name: l.header, cards }] : [];
  });
  const usual = Object.fromEntries(['creature', 'instant', 'sorcery', 'artifact', 'enchantment', 'battle', 'planeswalker', 'land', 'basic'].flatMap((k) => (num(raw?.[k]) !== null ? [[k, raw[k]]] : [])));
  return { decks: num(d.card?.num_decks), themes: themes.sort((a: Theme, b: Theme) => b.n - a.n), drawers, usual };
}

type Kept<T> = { id: string; at: number; of: T | null };
/** A page of theirs, `null` where they have none. What was kept is shown when they cannot be reached. */
async function page<T>(path: string, read: (raw: any) => T, keep = FOR): Promise<T | null> {
  const id = `edhrec:${path}`, had = await get<Kept<T>>(COL, id).catch(() => null);
  if (had && Date.now() - had.at < keep) return had.of;
  try {
    let raw = await ask(path);
    // Two that lead together stand under one order of their names; the other one points to it.
    if (raw?.redirect) raw = await ask(String(raw.redirect).replace(/^\//, ''));
    const of = raw && !raw.redirect ? read(raw) : null;
    await put<Kept<T>>(COL, { id, at: Date.now(), of });
    return of;
  } catch (e) {
    if (had) return had.of;
    throw e;
  }
}
async function ask(path: string): Promise<any> {
  const res = await fetch(`${ROOT}${path}.json`, { signal: AbortSignal.timeout(45_000) });
  if (res.status === 403 || res.status === 404) return null; // how they say that there is no such page
  if (!res.ok) throw new Error('EDHREC isn’t answering right now');
  return res.json();
}

const some = (p: Plan | null) => (p?.drawers.length ? p : null);
/** What decks of this commander (or of two together) play, all of them or those of one theme. */
export const planOf = async (leaders: string[], theme?: string) => some(await page(`commanders/${leaders.map(slugOf).join('-')}${theme ? `/${theme}` : ''}`, planIn));
/** What decks of a theme play in these colors, whoever leads them. */
export const planOfTheme = async (theme: string, colors: string[]) => some(await page(`tags/${theme}/${colorsOf(colors)}`, planIn));
/** Every theme they know, the most played first. */
export const allThemes = async (): Promise<Theme[]> => (await page('tags', (raw) => (raw?.container?.json_dict?.cardlists?.[0]?.cardviews ?? []).map((c: any): Theme => ({ slug: String(c.url).split('/').pop()!, name: c.name, n: num(c.num_decks) ?? 0 })), LONG)) ?? [];

/** The share of the decks that could play it and do, of a hundred. */
export const share = (r: Rec) => (r.of ? (r.inDecks / r.of) * 100 : 0);
export const ORDERS = [['theirs', 'EDHREC’s order'], ['share', 'Most played'], ['synergy', 'Synergy'], ['lift', 'Lift'], ['trend', 'On the rise'], ['name', 'Name']] as const;
export type Order = (typeof ORDERS)[number][0];
export function inOrder(cards: Rec[], by: Order): Rec[] {
  if (by === 'theirs') return cards;
  const of = (r: Rec) => (by === 'share' ? share(r) : by === 'name' ? 0 : r[by] ?? -Infinity);
  return [...cards].sort((a, b) => (by === 'name' ? a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }) : of(b) - of(a) || share(b) - share(a)));
}
/** The picture of a printing, by its id: Scryfall's addresses are made of it. */
export const pictureAt = (id: string, size = 'normal') => `https://cards.scryfall.io/${size}/front/${id[0]}/${id[1]}/${id}.jpg`;
/** The figures of a card as one reads them. */
export const said = (r: Rec) => ({
  share: r.of ? `${share(r) >= 10 || !share(r) ? Math.round(share(r)) : share(r).toFixed(1)}%` : null,
  synergy: r.synergy === null ? null : `${r.synergy > 0 ? '+' : r.synergy < 0 ? '−' : ''}${Math.abs(Math.round(r.synergy * 100))}%`,
  lift: r.lift === null ? null : r.lift >= 10 ? String(Math.round(r.lift)) : r.lift.toFixed(1),
  trend: r.trend === null ? null : r.trend >= 0.6 ? 'Rising' : r.trend <= -0.6 ? 'Falling' : 'Steady',
});
