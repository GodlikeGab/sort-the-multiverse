/**
 * Searching all of Magic: what is asked, in words (`criteria`) and in Scryfall's (`askOf`), what the letters
 * typed could mean (`hints`), and what was asked last. Nothing here is for a card still to decide.
 */
import { FORMATS, formatName } from './api';
import { cached } from './news';
import { money } from './money';
import { bare, builderTerms, emptyBuilder, isNot, type Builder, type NumCrit } from './query';
import { getJson, searchPage, type SearchPage } from './scryfall';
import { allTraits, LANGS, traitName } from './traits';

/* ---------- what is asked ---------- */

export type Show = 'cards' | 'art' | 'prints';
export interface Ask { text: string; b: Builder; order: string; show: Show; /** Tokens, emblems and the like too. */ extras?: boolean }
export const emptyAsk = (x: Partial<Ask> = {}): Ask => ({ text: '', b: emptyBuilder(), order: 'best', show: 'cards', ...x });

/** Each with the order Scryfall knows it by. */
export const ORDERS: [string, string, string, 'asc' | 'desc' | 'auto'][] = [
  ['best', 'Best match', 'edhrec', 'auto'], ['name', 'Name', 'name', 'auto'], ['new', 'Newest first', 'released', 'desc'], ['shown', 'Last revealed', 'spoiled', 'desc'], ['old', 'Oldest first', 'released', 'asc'],
  ['set', 'Set and number', 'set', 'auto'], ['mv', 'Mana value', 'cmc', 'asc'], ['color', 'Color', 'color', 'auto'], ['rarity', 'Rarity', 'rarity', 'auto'],
  ['cheap', 'Cheapest first', 'usd', 'asc'], ['dear', 'Dearest first', 'usd', 'desc'], ['power', 'Power', 'power', 'desc'], ['toughness', 'Toughness', 'toughness', 'desc'], ['artist', 'Artist', 'artist', 'auto'],
];
export const SHOWS: [Show, string][] = [['cards', 'Each card once'], ['art', 'Every artwork'], ['prints', 'Every printing']];

/** The question in Scryfall's words; what is typed goes along as it is, so its own words work in the field too. */
export function askOf(a: Ask): string {
  const typed = a.text.trim().replace(/[“”]/g, '"').replace(/[‘’]/g, "'"), t = builderTerms(a.b);
  if (typed) t.unshift(/\bor\b/i.test(typed) && t.length ? `(${typed})` : typed);
  return t.join(' ');
}
/** The first page for it. */
export function ask(a: Ask): Promise<SearchPage> {
  const [, , order, dir] = ORDERS.find(([k]) => k === a.order) ?? ORDERS[0];
  const p = new URLSearchParams({ q: askOf(a), unique: a.show, order, dir });
  if (a.extras) p.set('include_extras', 'true');
  return searchPage(`https://api.scryfall.com/cards/search?${p}`);
}
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘]/g, "'");
/** Best match: the card called just that first, then what begins with it, the rest as it came. */
export function bestFirst<T extends { name: string }>(typed: string, cards: T[]): T[] {
  const w = plain(typed.trim());
  if (!w) return cards;
  const at = (c: T) => { const n = plain(c.name); return n === w || n.split(' // ')[0] === w ? 0 : n.startsWith(w) ? 1 : 2; };
  return cards.map((c, i) => [at(c), i, c] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
}
/** Plain words, and nothing of Scryfall's own language. */
export const isPlain = (text: string) => !/[:=<>"!()/]|(^|\s)-\w/.test(text);

/** The card somebody meant who spelled it otherwise. */
export async function meant(text: string): Promise<string | null> {
  const c = await getJson(`https://api.scryfall.com/cards/named?fuzzy=${encodeURIComponent(text.trim())}`).catch(() => null);
  return c?.name ?? closest(text, await cached('names', 2 * WEEK, () => catalog('card-names')).catch(() => []));
}
/** How many letters to change, swap, put in or take out to make one of the other; more than two is another word. */
function apart(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i), above: number[] = [];
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], above[j - 2] + 1); // two letters changed places
    }
    if (Math.min(...next) > 2) return 3;
    above = row;
    row = next;
  }
  return row[b.length];
}
/** The name whose words are nearest to those typed, each of them found in it with at most two letters wrong (one in a short word). */
export function closest(text: string, names: string[]): string | null {
  const words = plain(text).split(/[^a-z0-9']+/).filter((w) => w.length > 1);
  let best: [number, string] | null = null;
  if (!words.length) return null;
  for (const name of names) {
    const has = plain(name).split(/[^a-z0-9']+/).filter(Boolean);
    let off = (has.length - words.length) * 0.1;
    if (off < 0) continue;
    for (const w of words) {
      const d = Math.min(...has.map((h) => (h === w ? 0 : h.startsWith(w) && w.length > 2 ? 0.3 : w.length < 3 ? 3 : apart(w, h))));
      if (d > (w.length < 5 ? 1 : 2)) { off = 99; break; }
      off += d;
    }
    if (off < 99 && (!best || off < best[0])) best = [off, name];
  }
  return best && best[1];
}
export const randomCard = (): Promise<any> => getJson(`https://api.scryfall.com/cards/random?q=${encodeURIComponent('game:paper -is:funny')}`);
export interface Ruling { date: string; text: string }
export const rulings = async (id: string): Promise<Ruling[]> => ((await getJson(`https://api.scryfall.com/cards/${id}/rulings`)).data ?? []).map((r: any) => ({ date: r.published_at, text: r.comment }));

/* ---------- the same in plain words, each with its way out ---------- */

const COLOR: Record<string, string> = { W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green', C: 'Colorless' };
const list = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);
const without = (s: string, x: string) => list(s).filter((y) => y !== x).join(', ');
const said = (v: string, name = (x: string) => x) => (isNot(v) ? `Not ${name(bare(v))}` : name(v));
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const OP: Record<string, string> = { '=': '', '!=': 'not ', '<': 'below ', '>': 'above ', '<=': 'up to ', '>=': 'at least ' };
const figure = (name: string, c: NumCrit, to: (s: string) => string = (s) => s) => {
  const a = c.a.trim(), b = c.b.trim();
  if (c.op !== 'range') return a ? `${name} ${OP[c.op]}${to(a)}` : null;
  return a && b ? (a === b ? `${name} ${to(a)}` : `${name} ${to(a)} to ${to(b)}`) : a ? `${name} at least ${to(a)}` : b ? `${name} up to ${to(b)}` : null;
};

export interface Criterion { key: string; says: string; off: (b: Builder) => Builder }
/** Everything a builder asks for, one by one. `setName`: a set is called by its name where that is known. */
export function criteria(b: Builder, setName: (code: string) => string = (c) => c.toUpperCase()): Criterion[] {
  const e = emptyBuilder(), out: Criterion[] = [];
  const add = (says: string | null | false, off: (b: Builder) => Builder) => { if (says) out.push({ key: `${out.length}${says}`, says, off }); };
  const drop = <K extends keyof Builder>(...ks: K[]) => (x: Builder) => ({ ...x, ...Object.fromEntries(ks.map((k) => [k, e[k]])) }) as Builder;
  const colors = (cs: string[], mode: string) => { const n = cs.map((c) => COLOR[c]).join(', '); return mode === 'exact' ? `Only ${n.toLowerCase()}` : mode === 'atmost' ? `At most ${n.toLowerCase()}` : n; };
  add(b.colors.length > 0 && colors(b.colors, b.colorMode), drop('colors', 'colorMode'));
  add(b.identity.length > 0 && `Identity: ${colors(b.identity, b.identityMode).toLowerCase()}`, drop('identity', 'identityMode'));
  for (const v of [...b.supertypes]) add(said(v), (x) => ({ ...x, supertypes: x.supertypes.filter((y) => y !== v) }));
  const kinds = b.cardTypes.filter((v) => !isNot(v));
  if (kinds.length > 1 && b.cardTypeMode === 'any') add(kinds.join(' or '), (x) => ({ ...x, cardTypes: x.cardTypes.filter(isNot) }));
  else for (const v of kinds) add(v, (x) => ({ ...x, cardTypes: x.cardTypes.filter((y) => y !== v) }));
  for (const v of b.cardTypes.filter(isNot)) add(said(v), (x) => ({ ...x, cardTypes: x.cardTypes.filter((y) => y !== v) }));
  for (const v of list(b.subtypes)) add(said(v, capital), (x) => ({ ...x, subtypes: without(x.subtypes, v) }));
  add(figure('Mana value', b.mv), drop('mv'));
  add(b.manaCost.trim() && `${b.costExact ? 'Costs' : 'Cost with'} ${b.manaCost.trim()}`, drop('manaCost', 'costExact'));
  add(b.produces.length > 0 && `Makes ${b.produces.map((c) => COLOR[c].toLowerCase()).join(', ')} mana`, drop('produces'));
  for (const v of b.traits ?? []) add(said(v, traitName), (x) => ({ ...x, traits: (x.traits ?? []).filter((y) => y !== v) }));
  if (b.isCommander) add('Can be a commander', drop('isCommander'));
  add(b.name.trim() && `Named “${b.name.trim()}”`, drop('name'));
  add(b.oracle.trim() && `Says “${b.oracle.trim()}”`, drop('oracle', 'loose'));
  for (const v of list(b.keywords)) add(said(v, capital), (x) => ({ ...x, keywords: without(x.keywords, v) }));
  add(b.flavor.trim() && `Flavor “${b.flavor.trim()}”`, drop('flavor'));
  add(!!b.lore?.trim() && `About ${b.lore.trim()}`, drop('lore'));
  add(figure('Power', b.power), drop('power'));
  add(figure('Toughness', b.toughness), drop('toughness'));
  add(figure('Loyalty', b.loyalty), drop('loyalty'));
  add(b.rarities.length > 0 && b.rarities.map(capital).join(' or '), drop('rarities'));
  for (const v of b.sets.split(/[\s,]+/).filter(Boolean)) add(said(v, setName), (x) => ({ ...x, sets: x.sets.split(/[\s,]+/).filter((y) => y && y !== v).join(', ') }));
  add(figure('Year', b.year), drop('year'));
  add(b.artist.trim() && `Art by ${b.artist.trim()}`, drop('artist'));
  add(!!b.lang && (LANGS.find(([k]) => k === b.lang)?.[1] ?? b.lang), drop('lang'));
  for (const l of b.legalities) if (l.format) add(`${capital(l.status)} in ${formatName(l.format)}`, (x) => ({ ...x, legalities: x.legalities.filter((y) => y !== l && !(y.format === l.format && y.status === l.status)) }));
  add(figure('Price', b.usd, (s) => money(Number(s))), drop('usd'));
  add(figure('Euros', b.eur), drop('eur'));
  add(b.games.length > 0 && `On ${b.games.map((g) => ({ paper: 'paper', arena: 'Arena', mtgo: 'MTGO' })[g] ?? g).join(' or ')}`, drop('games'));
  add(b.raw.trim() || null, drop('raw'));
  return out;
}

/* ---------- what there is to ask for ---------- */

export interface SetFact { code: string; name: string; date: string; icon: string | null; type: string; block?: string; blockCode?: string; cards: number; digital?: boolean; parent?: string }
export interface Facts { types: string[]; words: string[]; artists: string[]; sets: SetFact[] }
const WEEK = 7 * 86400_000;

/** Every set there is, the newest first. */
export const allSets = (force = false): Promise<SetFact[]> => cached('sets-all', 12 * 3600_000, async () => ((await getJson('https://api.scryfall.com/sets')).data ?? []).map((s: any): SetFact => ({
  code: s.code, name: s.name, date: s.released_at ?? '', icon: s.icon_svg_uri ?? null, type: s.set_type, cards: s.card_count ?? 0,
  ...(s.block ? { block: s.block, blockCode: s.block_code } : {}), ...(s.digital ? { digital: true } : {}), ...(s.parent_set_code ? { parent: s.parent_set_code } : {}),
})).sort((a: SetFact, b: SetFact) => b.date.localeCompare(a.date)), force, true);

const catalog = async (name: string): Promise<string[]> => (await getJson(`https://api.scryfall.com/catalog/${name}`)).data ?? [];
/** The names of everything there is to ask for, one list after the other so that a search never waits for more than one of them. */
export async function facts(): Promise<Facts> {
  const sets = await allSets();
  const rest = await cached('facts', 2 * WEEK, async () => {
    const types: string[] = [], words: string[] = [];
    for (const n of ['creature-types', 'planeswalker-types', 'land-types', 'artifact-types', 'enchantment-types', 'spell-types', 'battle-types']) types.push(...await catalog(n));
    for (const n of ['keyword-abilities', 'keyword-actions', 'ability-words']) words.push(...await catalog(n));
    return { types: [...new Set(types)], words: [...new Set(words)], artists: await catalog('artist-names') };
  });
  return { ...rest, sets };
}

/* ---------- what the letters typed could mean ---------- */

export interface Hint { key: string; name: string; /** What it is. */ note: string; icon?: string | null; /** What of the text it stands for. */ takes: string; to?: string; set?: (b: Builder) => Builder }
const GROUPS: Record<string, string> = {
  azorius: 'WU', dimir: 'UB', rakdos: 'BR', gruul: 'RG', selesnya: 'WG', orzhov: 'WB', izzet: 'UR', golgari: 'BG', boros: 'WR', simic: 'UG',
  bant: 'WUG', esper: 'WUB', grixis: 'UBR', jund: 'BRG', naya: 'WRG', abzan: 'WBG', jeskai: 'WUR', sultai: 'UBG', mardu: 'WBR', temur: 'URG',
};
const TYPES = ['Creature', 'Instant', 'Sorcery', 'Artifact', 'Enchantment', 'Planeswalker', 'Land', 'Battle', 'Kindred'];
const SUPER = ['Legendary', 'Basic', 'Snow', 'World'];
const join = (s: string, x: string) => (list(s).some((y) => plain(y) === plain(x)) ? s : [...list(s), x].join(', '));
const plus = (xs: string[], x: string) => (xs.includes(x) ? xs : [...xs, x]);

/** 0 when it is just that, 1 when it begins with it, 2 when a word in it does, 9 when none does. */
export function fits(typed: string, name: string): number {
  const n = plain(name);
  return n === typed ? 0 : n.startsWith(typed) ? 1 : n.includes(` ${typed}`) || n.includes(`-${typed}`) ? 2 : 9;
}

/**
 * What to ask for instead of a name: the whole of what is typed, or its last word ("red goblin", then
 * Goblin). A few of each kind, the closest first. `own`: decks by name, with the way to them.
 */
export function hints(text: string, f: Facts | null, own: { name: string; note: string; to: string; also?: string }[] = []): Hint[] {
  if (!isPlain(text)) return [];
  const whole = plain(text.trim()), last = whole.split(/\s+/).pop()!, out: [number, Hint][] = [];
  if (whole.length < 2) return [];
  const look = (w: string, away: number) => {
    const best = <T,>(all: T[], name: (t: T) => string, max: number, make: (t: T) => Omit<Hint, 'takes' | 'key'>, least = 2) => {
      if (w.length < least) return;
      all.map((t) => [fits(w, name(t)), t] as const).filter(([d]) => d < (away ? 2 : 9)).sort((a, b) => a[0] - b[0] || name(a[1]).length - name(b[1]).length).slice(0, max)
        .forEach(([d, t]) => { const h = make(t); out.push([d + away, { ...h, key: `${h.note}:${h.name}`, takes: w }]); });
    };
    best(Object.entries(COLOR), (x) => x[1], 1, ([c, name]) => ({ name, note: 'color', set: (b) => ({ ...b, colors: plus(b.colors, c) }) }), 3);
    best(Object.entries(GROUPS), (x) => x[0], 1, ([n, cs]) => ({ name: capital(n), note: 'colors', set: (b) => ({ ...b, identity: [...cs], identityMode: 'atmost' }) }), 3);
    best(TYPES, (x) => x, 1, (t) => ({ name: t, note: 'type', set: (b) => ({ ...b, cardTypes: plus(b.cardTypes, t) }) }), 3);
    best(SUPER, (x) => x, 1, (t) => ({ name: t, note: 'type', set: (b) => ({ ...b, supertypes: plus(b.supertypes, t) }) }), 3);
    best(allTraits(), (x) => x.name, 2, (t) => ({ name: t.name, note: t.term.startsWith('otag') ? 'what it does' : 'kind', set: (b) => ({ ...b, traits: plus(b.traits ?? [], t.term) }) }), 3);
    best(FORMATS, formatName, 1, (t) => ({ name: formatName(t), note: 'format', set: (b) => (b.legalities.some((l) => l.format === t) ? b : { ...b, legalities: [...b.legalities, { status: 'legal', format: t }] }) }), 3);
    if (f) {
      best(f.types, (x) => x, 2, (t) => ({ name: t, note: 'type', set: (b) => ({ ...b, subtypes: join(b.subtypes, t) }) }));
      best(f.words, (x) => x, 2, (t) => ({ name: capital(t), note: 'ability', set: (b) => ({ ...b, keywords: join(b.keywords, t) }) }), 3);
      best(f.sets.filter((s) => !s.parent && !s.digital), (x) => x.name, 2, (s) => ({ name: s.name, note: `set, ${s.date.slice(0, 4)}`, icon: s.icon, set: (b) => ({ ...b, sets: join(b.sets, s.code) }) }), 3);
      best(f.artists, (x) => x, 1, (t) => ({ name: t, note: 'artist', set: (b) => ({ ...b, artist: t }) }), 4);
    }
    best(own, (x) => `${x.name} ${x.also ?? ''}`, 3, (x) => ({ name: x.name, note: x.note, to: x.to }), 3);
  };
  look(whole, 0);
  if (last !== whole && last.length > 2) look(last, 0.5);
  const seen = new Set<string>();
  return out.sort((a, b) => a[0] - b[0]).map(([, h]) => h).filter((h) => !seen.has(h.key) && seen.add(h.key)).slice(0, 10);
}
/** The text without what a hint stood for. */
export const rest = (text: string, h: Hint) => { const t = text.trim(), i = plain(t).lastIndexOf(h.takes); return i < 0 ? '' : t.slice(0, i).trim(); };

/* ---------- what was asked last ---------- */

const NOW = 'stm.search', PAST = 'stm.searches';
const parse = <T,>(key: string, or: T): T => { try { return JSON.parse(localStorage.getItem(key) ?? '') ?? or; } catch { return or; } };
const keep = (key: string, v: unknown) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* a full or closed store only forgets */ } };
const whole = (a: Partial<Ask> | null): Ask => ({ ...emptyAsk(), ...a, b: { ...emptyBuilder(), ...a?.b } });
/** The search as it was left. */
export const lastAsk = (): Ask => whole(parse<Partial<Ask> | null>(NOW, null));
export const keepAsk = (a: Ask) => keep(NOW, a);
export const isEmpty = (a: Ask) => !askOf(a);
/** A search in a few words, for the list of the last ones. */
export const titleOf = (a: Ask, setName?: (c: string) => string) => [a.text.trim(), ...criteria(a.b, setName).map((c) => c.says)].filter(Boolean).join(', ');
export const pastAsks = (): Ask[] => parse<Partial<Ask>[]>(PAST, []).map(whole);
/** Remembers one that led somewhere; the same question stands there once. */
export function remember(a: Ask) {
  if (isEmpty(a)) return;
  const q = askOf(a);
  keep(PAST, [a, ...pastAsks().filter((x) => askOf(x) !== q)].slice(0, 8));
}
export const forget = () => keep(PAST, []);

