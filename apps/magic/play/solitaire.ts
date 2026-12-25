import { lsKey } from '../../../shared/app';
import type { Card } from '../api';
import { roll } from './game';

/**
 * A deck in progress played alone (December 2026): the kept cards and blank basic lands up to 99,
 * dealt, drawn and laid out as at a table. It keeps track of cards and nothing else: no mana, no
 * rules, no advice. Every step gives back a new table, so the ones before it are the undo.
 */
export type Zone = 'library' | 'hand' | 'field' | 'grave' | 'exile' | 'command';
/** One card on the table. `c` is its id in the deck, '' for a blank basic land; a token has a name instead. */
export interface Piece { k: number; c: string; token?: string; tapped?: boolean; /** Counters on it. */ n?: number; /** Its other side is up. */ over?: boolean }
export interface Solo {
  /** 0 = still looking at the opening hand. */
  turn: number;
  tax: number; mulligans: number; next: number;
  zones: Record<Zone, Piece[]>;
}
export const ZONE_NAMES: Record<Zone, string> = { library: 'Library', hand: 'Hand', field: 'Battlefield', grave: 'Graveyard', exile: 'Exile', command: 'Command zone' };

export function shuffled<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = roll(i + 1) - 1; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const take = (s: Solo, n: number): Solo => ({ ...s, zones: { ...s.zones, hand: [...s.zones.hand, ...s.zones.library.slice(0, n)], library: s.zones.library.slice(n) } });

export function deal(ids: string[], commander: string | null, mulligans = 0): Solo {
  const all = [...ids, ...Array<string>(Math.max(0, 99 - ids.length)).fill('')].map((c, k) => ({ k, c }));
  return take({ turn: 0, tax: 0, mulligans, next: all.length + 1, zones: { library: shuffled(all), hand: [], field: [], grave: [], exile: [], command: commander ? [{ k: all.length, c: commander }] : [] } }, 7);
}
/** The first new hand is free; after that, one card goes to the bottom for each. */
export const owed = (s: Solo) => (s.turn === 0 ? Math.max(0, s.mulligans - 1 - (7 - s.zones.hand.length)) : 0);

export const draw = (s: Solo, n = 1) => take(s, n);
export const nextTurn = (s: Solo): Solo => take({ ...s, turn: s.turn + 1, zones: { ...s.zones, field: s.zones.field.map((p) => (p.tapped ? { ...p, tapped: false } : p)) } }, 1);
export const shuffle = (s: Solo): Solo => ({ ...s, zones: { ...s.zones, library: shuffled(s.zones.library) } });

export const where = (s: Solo, k: number) => (Object.keys(s.zones) as Zone[]).find((z) => s.zones[z].some((p) => p.k === k)) ?? null;
export const find = (s: Solo, k: number) => { const z = where(s, k); return z ? s.zones[z].find((p) => p.k === k)! : null; };

/** Moves a card to a zone: onto the end of it, or the top or bottom of the library. A token that leaves the battlefield is gone. */
export function move(s: Solo, k: number, to: Zone, o: { tapped?: boolean; over?: boolean; bottom?: boolean } = {}): Solo {
  const from = where(s, k);
  const p = find(s, k);
  if (!from || !p) return s;
  const zones = { ...s.zones, [from]: s.zones[from].filter((x) => x.k !== k) };
  const now: Piece = { k: p.k, c: p.c, ...(p.token ? { token: p.token } : {}), ...(o.tapped ? { tapped: true } : {}), ...(o.over ? { over: true } : {}) };
  if (!p.token || to === 'field') zones[to] = to === 'library' && !o.bottom ? [now, ...zones[to]] : [...zones[to], now];
  return { ...s, tax: from === 'command' && to === 'field' ? s.tax + 2 : s.tax, zones };
}
export const change = (s: Solo, k: number, f: (p: Piece) => Piece): Solo => ({ ...s, zones: { ...s.zones, field: s.zones.field.map((p) => (p.k === k ? f(p) : p)) } });
export const token = (s: Solo, name: string): Solo => ({ ...s, next: s.next + 1, zones: { ...s.zones, field: [...s.zones.field, { k: s.next, c: '', token: name }] } });

/* ---------- what a card is ---------- */

const face = (c: Card, over?: boolean) => (over ? c.faces?.[1]?.typeLine : c.faces?.[0]?.typeLine) ?? (c.typeLine ?? '').split(' // ')[over ? 1 : 0] ?? c.typeLine ?? '';
export const isLand = (c: Card | undefined, p: Piece) => (p.token ? false : !c || /\bLand\b/.test(face(c, p.over)));
/** Played, it does its work and goes to the graveyard. */
export const isSpell = (c: Card | undefined, over?: boolean) => !!c && /\b(Instant|Sorcery)\b/.test(face(c, over));
const BASICS: Record<string, string> = { W: 'Plains', U: 'Island', B: 'Swamp', R: 'Mountain', G: 'Forest' };
/** One colour: its basic land. More: left blank, to be whichever you need. */
export const basicName = (identity: string[]) => (identity.length === 1 ? BASICS[identity[0]] ?? 'Basic land' : identity.length ? 'Basic land' : 'Wastes');

/* ---------- kept on the phone ---------- */

const KEY = lsKey('solo');
export const keepSolo = (project: number | string, s: Solo) => { try { localStorage.setItem(KEY, JSON.stringify({ project: String(project), s })); } catch { /* full, or private mode */ } };
/** The table left open for this project. */
export function openSolo(project: number | string): Solo | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { project: string; s: Solo } | null;
    return v?.project === String(project) && v.s.zones.library ? v.s : null;
  } catch { return null; }
}
/** The deck's cards that are on a table, wherever they lie. */
export const cardsOn = (s: Solo) => new Set(Object.values(s.zones).flat().map((p) => p.c).filter(Boolean));
