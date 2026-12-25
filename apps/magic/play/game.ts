import { lsKey } from '../../../shared/app';

/**
 * A game of Commander as it is played (December 2026). Everything that happens is written down in
 * order and the life totals are worked out from that list, so undo is exact and the whole game can
 * be drawn afterwards. The game on the table is kept on the phone (a reload or a call loses
 * nothing); a finished one is saved in `mtggames` and backed up with the rest.
 */
export const GAMES = 'mtggames';

/** dmg = combat damage from one commander (`by`), which costs the same amount of life. */
export type Kind = 'life' | 'dmg' | 'poison' | 'tax' | 'monarch' | 'first' | 'left';
/** One thing that happened: seconds into the game, to which seat, what, and how much. */
export interface Happening { t: number; s: number; k: Kind; d: number; by?: number }
/** Seat 0 is you. `hue` is a place in HUES, which the seat keeps on the table and in the drawing after. */
export interface Seat { name: string; hue: number }
export interface Deck { id: number | null; name: string }
export interface Game {
  id: string; at: number; life: number; seats: Seat[];
  /** Two players on each long side of the phone, rather than rows facing each other. */
  around: boolean;
  deck: Deck | null; log: Happening[];
}
export type Out = 'life' | 'poison' | 'commander' | 'left';
export interface Standing { life: number; poison: number; tax: number; /** Damage taken, by the commander's seat. */ dmg: number[]; out: Out | null }

/** A finished game, or one written down afterwards (no lives, no drawing). `won` is about you. */
export interface Played {
  id: string; date: string; minutes: number | null; deck: Deck | null; won: boolean | null;
  players: { name: string; hue: number; life: number | null; out: Out | null }[];
  winner: number | null;
  /** Each change of a life total: seconds, then every seat's life. */
  line: number[][];
}

/** Six colours that stay apart on black for every kind of eyesight (checked), in a fixed order. */
export const HUES = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23'];
export const LIVES = [20, 25, 30, 40];
export const LETHAL = { commander: 21, poison: 10 };
export const OUT_SAYS: Record<Out, string> = { life: 'No life left', poison: '10 poison', commander: '21 from a commander', left: 'Left the game' };

/* ---------- what happens ---------- */

export const seconds = (g: Game) => Math.max(0, Math.round((Date.now() - g.at) / 100) / 10);

/** Adds something that happened; a run of taps on the same thing within a moment is one step, even while others tap too. */
export function happen(g: Game, h: Omit<Happening, 't'>): Game {
  const t = seconds(g);
  if (h.k === 'life' || h.k === 'dmg' || h.k === 'poison' || h.k === 'tax') {
    for (let i = g.log.length - 1; i >= 0 && t - g.log[i].t < 2.5; i--) {
      const was = g.log[i];
      if (was.k !== h.k || was.s !== h.s || was.by !== h.by) continue;
      const rest = [...g.log.slice(0, i), ...g.log.slice(i + 1)];
      const d = was.d + h.d;
      return { ...g, log: d ? [...rest, { ...was, t, d }] : rest };
    }
  }
  return { ...g, log: [...g.log, { ...h, t }] };
}
export const undo = (g: Game): Game => ({ ...g, log: g.log.slice(0, -1) });

function apply(st: Standing[], h: Happening) {
  const s = st[h.s];
  if (!s) return;
  if (h.k === 'life') s.life += h.d;
  else if (h.k === 'poison') s.poison = Math.max(0, s.poison + h.d);
  else if (h.k === 'tax') s.tax = Math.max(0, s.tax + h.d);
  else if (h.k === 'dmg' && h.by != null) { s.dmg[h.by] = Math.max(0, s.dmg[h.by] + h.d); s.life -= h.d; }
}
const fresh = (g: Game): Standing[] => g.seats.map(() => ({ life: g.life, poison: 0, tax: 0, dmg: g.seats.map(() => 0), out: null }));

/** Where everyone stands now. */
export function standings(g: Game): Standing[] {
  const st = fresh(g);
  const left = g.seats.map(() => 0);
  for (const h of g.log) { if (h.k === 'left') left[h.s] += h.d; else apply(st, h); }
  st.forEach((s, i) => {
    s.out = left[i] > 0 ? 'left' : s.life <= 0 ? 'life' : s.poison >= LETHAL.poison ? 'poison' : s.dmg.some((d) => d >= LETHAL.commander) ? 'commander' : null;
  });
  return st;
}
/** Who holds the crown, who began. */
export const holder = (g: Game, k: 'monarch' | 'first'): number | null => {
  const h = [...g.log].reverse().find((x) => x.k === k);
  return h && h.d > 0 ? h.s : null;
};
/** The one player still in, once everyone else is out. */
export function lastStanding(g: Game): number | null {
  const still = standings(g).flatMap((s, i) => (s.out ? [] : [i]));
  return g.seats.length > 1 && still.length === 1 ? still[0] : null;
}

/** The life totals over time, thinned to at most `most` steps (first and last always kept). */
export function lifeLine(g: Game, most = 90): number[][] {
  const st = fresh(g);
  const all: number[][] = [[0, ...st.map((s) => s.life)]];
  for (const h of g.log) {
    if (h.k !== 'life' && h.k !== 'dmg') continue;
    apply(st, h);
    all.push([Math.round(h.t), ...st.map((s) => s.life)]);
  }
  if (all.length <= most) return all;
  const k = (all.length - 1) / (most - 1);
  return Array.from({ length: most }, (_, i) => all[Math.round(i * k)]);
}

export function finish(g: Game, winner: number | null, date: string): Played {
  const st = standings(g);
  return {
    id: g.id, date, minutes: Math.max(1, Math.round(seconds(g) / 60)), deck: g.deck, won: winner == null ? null : winner === 0, winner,
    players: g.seats.map((s, i) => ({ name: s.name, hue: s.hue, life: st[i].life, out: st[i].out })), line: lifeLine(g),
  };
}

/* ---------- around the phone ---------- */

/**
 * Who sits where, from the top of the phone down, and how far each panel is turned so that it reads
 * upright from that side. Seats run clockwise from yours, at the bottom left.
 */
export function seating(n: number, around: boolean): { rows: number[][]; turn: number[] } {
  if (n <= 2) return n === 1 ? { rows: [[0]], turn: [0] } : { rows: [[1], [0]], turn: [0, 180] };
  if (around) {
    const L = 90, R = -90;
    if (n === 3) return { rows: [[1, 2], [0]], turn: [0, L, R] };
    if (n === 4) return { rows: [[1, 2], [0, 3]], turn: [L, L, R, R] };
    if (n === 5) return { rows: [[2, 3], [1, 4], [0]], turn: [0, L, L, R, R] };
    return { rows: [[2, 3], [1, 4], [0, 5]], turn: [L, L, L, R, R, R] };
  }
  if (n === 3) return { rows: [[1, 2], [0]], turn: [0, 180, 180] };
  if (n === 4) return { rows: [[1, 2], [0, 3]], turn: [0, 180, 180, 0] };
  if (n === 5) return { rows: [[1, 2, 3], [0, 4]], turn: [0, 180, 180, 180, 0] };
  return { rows: [[1, 2, 3], [0, 5, 4]], turn: [0, 180, 180, 180, 0, 0] };
}

/* ---------- kept on the phone ---------- */

const KEY = lsKey('game'), POD = lsKey('pod');
const read = <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') as T | null; } catch { return null; } };
const write = (k: string, v: unknown) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode, or full */ } };

export const openGame = () => read<Game>(KEY);
export const keepGame = (g: Game | null) => write(KEY, g);

/** Your usual table: how many, from how much life, who, and with which deck. */
export interface Pod { n: number; life: number; names: string[]; around: boolean; deck: Deck | null }
export const pod = (): Pod => ({ n: 4, life: 40, names: [], around: true, deck: null, ...read<Partial<Pod>>(POD) });
export const keepPod = (p: Pod) => write(POD, p);
export const seatName = (p: Pod, i: number) => p.names[i]?.trim() || (i === 0 ? 'You' : `Player ${i + 1}`);
export const newGame = (p: Pod): Game => ({
  id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, at: Date.now(), life: p.life, around: p.around, deck: p.deck, log: [],
  seats: Array.from({ length: p.n }, (_, i) => ({ name: seatName(p, i), hue: i })),
});

/* ---------- chance ---------- */

/** A whole number from 1 to `sides`, every one as likely as the next. */
export function roll(sides: number): number {
  const top = Math.floor(0x1_0000_0000 / sides) * sides;
  const a = new Uint32Array(1);
  do crypto.getRandomValues(a); while (a[0] >= top);
  return (a[0] % sides) + 1;
}
export const flip = () => (roll(2) === 1 ? 'Heads' : 'Tails');

/* ---------- your record ---------- */

export interface Tally { deck: string; id: number | null; games: number; won: number }
/** Games and wins by deck, the most played first. Games without a result count as played, not as lost. */
export function tallies(list: Played[]): Tally[] {
  const by = new Map<string, Tally>();
  for (const g of list) {
    if (!g.deck) continue;
    const k = g.deck.id != null ? `#${g.deck.id}` : g.deck.name;
    const t = by.get(k) ?? { deck: g.deck.name, id: g.deck.id, games: 0, won: 0 };
    t.games++; if (g.won) t.won++;
    by.set(k, t);
  }
  return [...by.values()].sort((a, b) => b.games - a.games || b.won - a.won);
}
