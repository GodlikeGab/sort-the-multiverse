/**
 * The search builder's state and its translation into Scryfall search syntax
 * (https://scryfall.com/docs/syntax).
 */
import type { AnyAll, Builder, ColorMode, NumCrit } from '../../shared/magic';

export type { AnyAll, Builder, ColorMode, LegalityCrit, NumCrit, Op } from '../../shared/magic';

const num = (): NumCrit => ({ op: '=', a: '', b: '' });

export const emptyBuilder = (): Builder => ({
  name: '', oracle: '', flavor: '', keywords: '',
  cardTypes: [], cardTypeMode: 'any', supertypes: [], subtypes: '', subtypeMode: 'all',
  colors: [], colorMode: 'including', identity: [], identityMode: 'atmost',
  mv: num(), manaCost: '', produces: [],
  power: num(), toughness: num(), loyalty: num(),
  rarities: [], sets: '', year: num(), artist: '',
  legalities: [],
  usd: { op: '<=', a: '', b: '' }, eur: { op: '<=', a: '', b: '' },
  isCommander: false, games: [],
  raw: '', traits: [], traitMode: 'all', loose: false, costExact: false, lore: '', lang: '',
});

const quote = (s: string) => `"${s.replace(/["“”]/g, '').trim()}"`;
const list = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);
const group = (terms: string[], mode: AnyAll) =>
  terms.length <= 1 || mode === 'all' ? terms.join(' ') : `(${terms.join(' or ')})`;

/** Something to leave out has a minus before it, in every list of a builder. */
export const isNot = (v: string) => v.startsWith('-');
export const bare = (v: string) => v.replace(/^-\s*/, '');
/** What is wanted, any or all of it, and none of what is not. */
const wanted = (values: string[], term: (v: string) => string, mode: AnyAll): string[] => [
  group(values.filter((v) => !isNot(v)).map(term), mode), ...values.filter(isNot).map((v) => `-${term(bare(v))}`),
].filter(Boolean);
/** Two kinds of land are never one card: of those, any will do. */
export const LAND_TRAIT = /^-?is:(\w*land|dual|triome)$/;

function numTerm(key: string, c: NumCrit): string[] {
  const a = c.a.trim();
  const b = c.b.trim();
  if (c.op === 'range') {
    return [a && `${key}>=${a}`, b && `${key}<=${b}`].filter(Boolean) as string[];
  }
  return a ? [`${key}${c.op}${a}`] : [];
}

const COLOR_OPS: Record<ColorMode, string> = { exact: '=', including: '>=', atmost: '<=' };
function colorTerm(key: string, colors: string[], mode: ColorMode): string[] {
  if (!colors.length) return [];
  const real = colors.filter((c) => c !== 'C').join('').toLowerCase();
  if (!real) return [`${key}=c`]; // only "colorless" picked
  return [`${key}${COLOR_OPS[mode]}${real}`];
}

/** Builder state → list of Scryfall terms. */
export function builderTerms(b: Builder): string[] {
  const t: string[] = [];
  for (const w of b.name.split(/\s+/).filter(Boolean)) t.push(`name:${quote(w)}`);
  if (b.oracle.trim()) t.push(...(b.loose ? b.oracle.split(/[\s,]+/).filter(Boolean).map((w) => `o:${quote(w)}`) : [`o:${quote(b.oracle)}`]));
  if (b.flavor.trim()) t.push(`ft:${quote(b.flavor)}`);
  if (b.lore?.trim()) t.push(`lore:${quote(b.lore)}`);
  t.push(...wanted(list(b.keywords), (k) => `keyword:${quote(k)}`, 'all'));

  t.push(...wanted(b.cardTypes, (x) => `t:${x.toLowerCase()}`, b.cardTypeMode));
  t.push(...wanted(b.supertypes, (x) => `t:${x.toLowerCase()}`, 'all'));
  t.push(...wanted(list(b.subtypes), (x) => `t:${quote(x)}`, b.subtypeMode));

  t.push(...colorTerm('c', b.colors, b.colorMode));
  t.push(...colorTerm('id', b.identity, b.identityMode));

  t.push(...numTerm('mv', b.mv));
  if (b.manaCost.trim()) t.push(`m${b.costExact ? '=' : ':'}${b.manaCost.replace(/\s+/g, '')}`);
  if (b.produces.length) t.push(`produces:${b.produces.join('').toLowerCase()}`);

  t.push(...numTerm('pow', b.power), ...numTerm('tou', b.toughness), ...numTerm('loy', b.loyalty));

  if (b.rarities.length) t.push(group(b.rarities.map((r) => `r:${r}`), 'any'));
  t.push(...wanted(b.sets.split(/[\s,]+/).filter(Boolean), (s) => (s.includes(':') ? s.toLowerCase() : `s:${s.toLowerCase()}`), 'any'));
  t.push(...numTerm('year', b.year));
  if (b.artist.trim()) t.push(`a:${quote(b.artist)}`);

  for (const l of b.legalities) if (l.format) t.push(`${l.status}:${l.format}`);

  t.push(...numTerm('usd', b.usd), ...numTerm('eur', b.eur));

  if (b.lang) t.push(`lang:${b.lang}`);

  const traits = b.traits ?? [];
  t.push(...wanted(traits.filter((x) => !LAND_TRAIT.test(x)), (x) => x, b.traitMode ?? 'all'), ...wanted(traits.filter((x) => LAND_TRAIT.test(x)), (x) => x, 'any'));
  if (b.isCommander) t.push('is:commander');
  if (b.games.length) t.push(group(b.games.map((g) => `game:${g}`), 'any'));

  const raw = b.raw.trim();
  if (raw) t.push(/\bor\b/i.test(raw) ? `(${raw})` : raw);
  return t;
}

export interface ProjectContext {
  format: string | null;
  legalOnly: boolean;
  commander: { id: string; name: string; colorIdentity: string[] } | null;
}

/** The full query a project runs: builder + format + commander identity, minus basic lands. */
export function buildQuery(b: Builder, ctx: ProjectContext): string {
  const t = builderTerms(b);
  if (ctx.format && ctx.legalOnly) t.push(`legal:${ctx.format}`);
  if (ctx.commander) {
    const ci = ctx.commander.colorIdentity.join('').toLowerCase();
    t.push(ci ? `id<=${ci}` : 'id=c');
    // Excluded by id, not by name, so quotes or accents in the name can't break it.
    t.push(`-oracleid:${ctx.commander.id}`);
  }
  t.push('-t:basic'); // basics are added as counts in the project instead
  return t.join(' ');
}
