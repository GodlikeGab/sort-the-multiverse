import { useId, type CSSProperties, type ReactNode } from 'react';
import { Turn } from './Turn';

const polar = (deg: number, r: number) => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r] as const;
const p = ([x, y]: readonly [number, number]) => `${x.toFixed(2)} ${y.toFixed(2)}`;
/** A hundred marks, every tenth longer: fifty up each side, from the front of the table to the back. */
const MARK = Array.from({ length: 100 }, (_, i) => { const long = i % 10 === 0 || i % 10 === 9, a = i * 3.6 + 91.8; return `M${p(polar(a, long ? 80 : 83))}L${p(polar(a, long ? 93.5 : 90.5))}`; });
const MARKS = MARK.join('');
/** The rosette cut into the middle: circles that all pass through its centre. Twenty of them, so that the whole engraving is the same again after a tenth of a turn. */
const ROSE = Array.from({ length: 20 }, (_, i) => { const [x, y] = polar(i * 18, 34); return `M${(x - 34).toFixed(2)} ${y.toFixed(2)}a34 34 0 1 0 68 0a34 34 0 1 0 -68 0`; }).join('');
const RINGS = [100, 96.5, 77, 73.5, 34];

/** The stones set for the colours of a deck, in their usual order. */
const STONE: Record<string, [string, string]> = { W: ['#fffbe2', '#e8d48a'], U: ['#8fd2ff', '#1172e0'], B: ['#c9b3e8', '#4d3478'], R: ['#ff9d7d', '#e2341c'], G: ['#8df2ae', '#149a4c'], C: ['#f2f6f7', '#7d8b91'] };
/** The light of a mark that stands for a basic land. */
export const LAND_LIGHT: Record<string, string> = { W: '#f6e4a0', U: '#4aa3ff', B: '#ad8fdd', R: '#ff7350', G: '#3ad684', C: '#c3d0d4' };

/** The colours steel takes as it is tempered, hotter each time: straw, bronze, purple, violet, blue, grey blue. One for each temper of a project. */
const TEMPER = ['#f0cd6e', '#d98a3e', '#b0568f', '#7a5fd0', '#3f8fe8', '#8fb6c6'];
export const temperOf = (n: number) => TEMPER[Math.min(n, TEMPER.length) - 1] ?? TEMPER[0];

/** Lines cut into stone: the groove in shadow, its lower lip in light. */
const Cut = ({ d, w = 0.9 }: { d: string; w?: number }) => <><path d={d} className="tt-lip" strokeWidth={w} transform="translate(0 0.9)" /><path d={d} className="tt-groove" strokeWidth={w} /></>;
const ring = (r: number) => `M${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

/** The side of the table, as far as it is seen, with the flutes cut into it. Its foot is drawn a little smaller: nearer to the eye, it comes out as wide as the top. */
const THICK = 13, FOOT = 103.4;
const SIDE = `M-106 0L${-FOOT} ${THICK}A${FOOT} ${FOOT} 0 0 0 ${FOOT} ${THICK}L106 0Z`;
const FLUTES = Array.from({ length: 82 }, (_, i) => { const a = 9 + i * 2, [x, y] = polar(a, 106), [u, v] = polar(a, FOOT); return `M${p([x, y + 1.6])}L${p([u, v + THICK - 1.4])}`; }).join('');

interface Top { lit?: number | null; colors?: string[]; done?: boolean }
const BOX = '-112 -112 224 224';

/** The slab: dark stone with a bright rim. */
const Slab = ({ id, flat }: { id: string; flat?: boolean }) => <>
  <defs>
    <radialGradient id={`${id}s`} cx="0.4" cy="0.16" r="0.92"><stop offset="0" stopColor="#3b484d" /><stop offset="0.38" stopColor="#1c2528" /><stop offset="1" stopColor="#090d0f" /></radialGradient>
    <linearGradient id={`${id}r`} x1="0.1" y1="0" x2="0.9" y2="1"><stop offset="0" stopColor="#dbe9ed" stopOpacity="0.62" /><stop offset="0.5" stopColor="#dbe9ed" stopOpacity="0.12" /><stop offset="1" stopColor="#dbe9ed" stopOpacity="0.5" /></linearGradient>
  </defs>
  {!flat && <>
    <linearGradient id={`${id}e`}><stop offset="0" stopColor="#1a2225" /><stop offset="0.2" stopColor="#465359" /><stop offset="0.46" stopColor="#1c2528" /><stop offset="0.78" stopColor="#0a0f11" /><stop offset="0.95" stopColor="#28343a" /><stop offset="1" stopColor="#12191c" /></linearGradient>
    <radialGradient id={`${id}f`}><stop offset="0.8" stopColor="#000" stopOpacity="0.8" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
    <circle cy="24" r="118" fill={`url(#${id}f)`} />
    <path d={SIDE} fill={`url(#${id}e)`} />
    <path d={FLUTES} className="tt-lip" strokeWidth="0.7" transform="translate(0.9 0)" /><path d={FLUTES} className="tt-groove" strokeWidth="1.1" />
    <path d={`M${-FOOT} ${THICK}A${FOOT} ${FOOT} 0 0 0 ${FOOT} ${THICK}`} fill="none" stroke={`url(#${id}r)`} strokeWidth="0.9" />
  </>}
  <circle r="106" fill={`url(#${id}s)`} />
  <circle r="105.4" fill="none" stroke={`url(#${id}r)`} strokeWidth="1.3" />
</>;
const Engraving = () => <>
  <Cut d={ROSE} w={0.5} />
  {RINGS.map((r) => <Cut key={r} d={ring(r)} w={r === 77 || r === 96.5 ? 1.3 : 0.6} />)}
  <Cut d={MARKS} w={1.5} />
</>;
/** The dark under what stands in the middle. */
const Shade = ({ id, flat }: { id: string; flat?: boolean }) => <>
  <radialGradient id={`${id}d`}><stop offset="0" stopColor="#000" stopOpacity="0.86" /><stop offset="0.55" stopColor="#000" stopOpacity="0.5" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
  {flat ? <circle r="70" fill={`url(#${id}d)`} /> : <ellipse cy="3" rx="74" ry="34" fill={`url(#${id}d)`} />}
</>;
/** The stones for the colours of a deck, set in the front of the table. */
function Stones({ id, colors }: { id: string; colors: string[] }) {
  const all = Object.keys(STONE).filter((c) => colors.includes(c));
  return <>{all.map((c, i) => {
    const [x, y] = polar(90 + ((all.length - 1) / 2 - i) * 15, 65);
    return (
      <g key={c} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
        <radialGradient id={`${id}${c}`} cx="0.42" cy="0.26" r="0.8"><stop offset="0" stopColor={STONE[c][0]} /><stop offset="1" stopColor={STONE[c][1]} /></radialGradient>
        <radialGradient id={`${id}g${c}`}><stop offset="0.3" stopColor={STONE[c][1]} stopOpacity="0.55" /><stop offset="1" stopColor={STONE[c][1]} stopOpacity="0" /></radialGradient>
        <circle r="17" fill={`url(#${id}g${c})`} /><circle r="7" className="tt-set" /><circle r="5.5" fill={`url(#${id}${c})`} /><ellipse cx="-1.4" cy="-2.2" rx="2.2" ry="1.3" fill="#fff" opacity="0.75" />
      </g>
    );
  })}</>;
}
/** One side of a ring of lights: which, how far round it is lit (with the clock, in degrees), and the drawing of it all. */
interface Half { side: 'l' | 'r'; turn: number; art: ReactNode }
/**
 * Lights that go round. Each side is drawn whole and once, behind a half-turning cover: the cover turns
 * (look.css), the drawing turns back as much inside it, and so the light goes from mark to mark without
 * anything being drawn again.
 */
const Lit = ({ halves }: { halves: Half[] }) => (
  <span className="tt-lit">
    {halves.map(({ side, turn, art }, i) => (
      <span key={i} className={side} style={{ '--a': `${turn.toFixed(1)}deg` } as CSSProperties}><span><span><svg viewBox={side === 'l' ? '-112 -112 112 224' : '0 -112 112 224'}>{art}</svg></span></span></span>
    ))}
  </span>
);
/** The first `lit` marks in light, from the front of the table up both sides. */
function Lights({ lit }: { lit?: number | null }) {
  const n = Math.round(Math.max(0, Math.min(100, lit ?? 0)));
  if (!n) return null;
  const art = (from: number) => { const d = MARK.slice(from, from + 50).join(''); return <><path d={d} strokeWidth="5" opacity="0.26" /><path d={d} strokeWidth="1.7" /></>; };
  return <Lit halves={[{ side: 'l', turn: Math.ceil(n / 2) * 3.6, art: art(0) }, { side: 'r', turn: -Math.floor(n / 2) * 3.6, art: art(50) }]} />;
}

/**
 * The engraved table the cards of a page stand on: dark stone as seen from a chair, a hundred marks
 * cut round it and a rosette in the middle. `lit` lights that many of the marks (today's decisions,
 * a round's share, the days until a set); the colours of the deck are stones set in the front of it.
 * `flat` is the same table seen from above.
 */
export function TableTop({ lit, colors = [], done, flat }: Top & { flat?: boolean }) {
  const id = useId();
  return (
    <span className={`tabletop ${flat ? 'flat' : ''} ${done ? 'done' : ''}`} aria-hidden>
      <span>
        <svg viewBox={BOX}><Slab id={id} flat={flat} /><Engraving />{!flat && <Stones id={id} colors={colors} />}<Shade id={id} flat={flat} /></svg>
        <Lights lit={lit} />
      </span>
    </span>
  );
}

/** Degrees the table turns from one deck to the next: its engraving is the same again after each. */
export const STEP = 36;
/**
 * The table under a row of decks (Shelf.tsx): it turns with them. Each deck has its own lights and
 * stones on it, which come to the front with it (`.tt-own`); the slab and its shine stay where they are.
 */
export function TurnTable({ decks, near }: { decks: (Top & { key: number | string })[]; /** The deck in the middle: only its neighbours are drawn as well. */ near: number }) {
  const id = useId();
  return (
    <span className="tabletop turning" aria-hidden>
      <span>
        <svg viewBox={BOX}><Slab id={id} /></svg>
        <svg viewBox={BOX} className="tt-cut"><Engraving /></svg>
        <svg viewBox={BOX}><Shade id={id} /></svg>
        {decks.map((d, i) => Math.abs(i - near) < 2 && <span key={d.key} className="tt-own" data-i={i}><svg viewBox={BOX}><Stones id={`${id}${i}`} colors={d.colors ?? []} /></svg><Lights lit={d.lit} /></span>)}
      </span>
    </span>
  );
}

/**
 * The table under the pile one swipes (Forge.ts moves it): what is cut into it turns on by a step with
 * every card, over marks that glow for a moment as if struck (`tt-hot`). The slab and its shine stay;
 * its edge (`tt-heat`) grows hot as the day's goal comes near, whatever was decided.
 */
export function StruckTable() {
  const id = useId();
  return (
    <span className="tabletop turning" aria-hidden>
      <span>
        <svg viewBox={BOX}><Slab id={id} /></svg>
        <span className="tt-cut"><svg viewBox={BOX}><Engraving /></svg><svg viewBox={BOX} className="tt-hot"><path d={MARKS} strokeWidth="6" opacity="0.28" /><path d={ring(96.5)} strokeWidth="5" opacity="0.2" /><path d={ring(96.5)} strokeWidth="1.3" /><path d={MARKS} strokeWidth="1.9" /></svg></span>
        <svg viewBox={BOX}><Shade id={id} /></svg>
        <svg viewBox={BOX} className="tt-heat">
          <linearGradient id={`${id}q`} x1="0" y1="0" x2="0" y2="1"><stop offset="0.3" stopColor="#ff7a22" stopOpacity="0" /><stop offset="1" stopColor="#ffab52" /></linearGradient>
          <path d={SIDE} fill={`url(#${id}q)`} opacity="0.55" /><circle r="102.5" fill="none" stroke={`url(#${id}q)`} strokeWidth="6" opacity="0.4" /><circle r="105.4" fill="none" stroke="#ffd9a0" strokeWidth="1.2" />
        </svg>
      </span>
    </span>
  );
}

/** One of those stones by itself. */
export function Gem({ c }: { c: string }) {
  const id = useId();
  return (
    <svg className="gem" viewBox="-9 -9 18 18" aria-hidden>
      <radialGradient id={id} cx="0.42" cy="0.26" r="0.8"><stop offset="0" stopColor={STONE[c][0]} /><stop offset="1" stopColor={STONE[c][1]} /></radialGradient>
      <circle r="8.4" className="tt-set" /><circle r="6.8" fill={`url(#${id})`} /><ellipse cx="-1.8" cy="-2.8" rx="2.7" ry="1.6" fill="#fff" opacity="0.75" />
    </svg>
  );
}

/** The marks in the order they light: from the front of the table up, one side and the other in turn. */
const UPWARD = Array.from({ length: 50 }, (_, k) => [k, 99 - k]).flat();
/** A ring of the stone the rounds of a project are cut in: what lights from the front up, and what from the back down, in what colour. */
export interface StoneRing { key: string; front: [number, string][]; back?: [number, string][] }
/**
 * The table from above with a ring of a hundred marks for every round, the first at the rim, each next
 * one inside it. `at` is the ring looked at, the others stand back; a tap on one picks it.
 */
export function RoundStone({ rings, at, heat, done, onPick, children }: { rings: StoneRing[]; at: number; /** So many tempers it has been through: their colours rise along its rim from the front, and go all the way round once it is done. */ heat?: number; done?: boolean; onPick?: (i: number) => void; children: ReactNode }) {
  const id = useId();
  const n = rings.length, step = Math.min(15, 49 / n), long = step * 0.7, rim = 97, free = rim - n * step;
  const mark = (i: number, ringAt: number) => {
    const a = i * 3.6 + 91.8, r = rim - ringAt * step, ten = i % 10 === 0 || i % 10 === 9;
    return `M${p(polar(a, r - long - (ten ? step * 0.16 : 0)))}L${p(polar(a, r))}`;
  };
  const width = (ringAt: number) => (rim - ringAt * step) * 0.0205;
  return (
    <span className="round-stone" onClick={onPick && ((e) => {
      const b = e.currentTarget.getBoundingClientRect();
      const r = (Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) / b.width) * 224;
      const i = Math.floor((rim + step * 0.15 - r) / step);
      if (i >= 0 && i < n && r < 106) onPick(i);
    })}>
      <span className="tabletop flat" aria-hidden><span>
        <svg viewBox={BOX}>
          <Slab id={id} flat />
          <g transform={`scale(${(free / 70).toFixed(3)})`}><Cut d={ROSE} w={0.6} /></g>
          {heat ? <>
            <linearGradient id={`${id}h`} x1="0" y1="1" x2="0" y2="0">{Array.from({ length: heat }, (_, i) => <stop key={i} offset={i / (done ? Math.max(1, heat - 1) : Math.max(6, heat))} stopColor={temperOf(i + 1)} />)}{!done && <stop offset={(heat + 0.4) / Math.max(6, heat)} stopColor={temperOf(heat)} stopOpacity="0" />}</linearGradient>
            <Cut d={ring(98.6)} w={0.7} /><circle r="101.9" fill="none" stroke={`url(#${id}h)`} strokeWidth="5.4" opacity="0.5" /><circle r="103.4" fill="none" stroke={`url(#${id}h)`} strokeWidth="0.9" />
          </> : <Cut d={ring(101)} w={0.7} />}
          {rings.map((r, i) => <g key={r.key}><Cut d={ring(rim - i * step - long - step * 0.15)} w={0.6} /><Cut d={UPWARD.map((m) => mark(m, i)).join('')} w={width(i)} /></g>)}
          <radialGradient id={`${id}d`}><stop offset="0" stopColor="#000" stopOpacity="0.9" /><stop offset="0.62" stopColor="#000" stopOpacity="0.56" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
          <circle r={free + 3} fill={`url(#${id}d)`} />
        </svg>
        {rings.map((r, i) => {
          // Its colours one after the other, for one side of it or for both.
          const paint = (parts: [number, string][], back: boolean, side?: 'l' | 'r') => {
            let from = 0;
            return parts.map(([k, light], j) => {
              const lit = back ? UPWARD.slice(100 - from - k, 100 - from) : UPWARD.slice(from, from + k);
              from += k;
              const d = lit.filter((m) => !side || (m < 50) === (side === 'l')).map((m) => mark(m, i)).join('');
              return d && <g key={j} style={{ '--light': light } as CSSProperties}>{side && <path d={d} strokeWidth={width(i) * 2.7} opacity="0.24" />}<path d={d} strokeWidth={width(i)} /></g>;
            });
          };
          const back = r.back ?? [], sum = (parts: [number, string][]) => parts.reduce((a, [k]) => a + k, 0), f = sum(r.front), b = sum(back);
          return i !== at ? <svg key={r.key} viewBox={BOX} className="ring" style={{ '--i': i } as CSSProperties}>{paint(r.front, false)}{paint(back, true)}</svg> : (
            <Lit key={r.key} halves={[
              { side: 'l', turn: Math.ceil(f / 2) * 3.6, art: paint(r.front, false, 'l') }, { side: 'r', turn: -Math.floor(f / 2) * 3.6, art: paint(r.front, false, 'r') },
              { side: 'l', turn: -Math.floor(b / 2) * 3.6, art: paint(back, true, 'l') }, { side: 'r', turn: Math.ceil(b / 2) * 3.6, art: paint(back, true, 'r') },
            ].filter((h) => h.turn) as Half[]} />
          );
        })}
      </span></span>
      <span className="rs-figure">{children}</span>
    </span>
  );
}

/** Something standing on the table: a deck, the sign of a set. */
export const OnTable = ({ children, ...top }: Top & { children: ReactNode }) => <div className="on-table recede"><TableTop {...top} />{children}</div>;

const LAYERS = 13;
/** The sign of a set, cast in metal and standing on the table: many copies of it, one behind the other. Drag it round. */
export function SetSign({ src }: { src: string }) {
  const cast = <span className="solid-body">{Array.from({ length: LAYERS }, (_, i) => <img key={i} src={src} alt="" className={i === 0 || i === LAYERS - 1 ? 'face' : ''} style={{ '--i': i - (LAYERS - 1) / 2 } as CSSProperties} />)}</span>;
  return (
    <Turn label="the sign of the set" className="set-sign" enter={-110}>
      <span className="solid">{cast}<span className="mirror" aria-hidden><span className="solid-scene">{cast}</span></span></span>
    </Turn>
  );
}

/** The table from above, with a figure in the middle of it: a goal met, a milestone on the way. */
export const Medallion = ({ children, className = '', ...top }: Top & { children: ReactNode; className?: string }) => (
  <span className={`medallion ${className}`}><TableTop flat {...top} /><span>{children}</span></span>
);

/** The marks of a small ring, from the one at the bottom up both sides to the top. */
const rings = new Map<string, string[]>();
function marksOf(n: number, thick: number) {
  const key = `${n} ${thick}`, had = rings.get(key);
  if (had) return had;
  const mark = (k: number) => { const a = 90 + (k * 360) / n; return `M${p(polar(a, 50 - thick))}L${p(polar(a, 50))}`; };
  const all = [mark(0)];
  for (let k = 1; k < n / 2; k++) all.push(mark(k) + mark(-k));
  if (n % 2 === 0) all.push(mark(n / 2));
  rings.set(key, all);
  return all;
}
/** The ring of the table, small: `n` marks that light from the bottom up both sides, always even; `p` goes from 0 to 1. */
export function Marks({ p: part, n = 50, thick = 8 }: { p: number; n?: number; thick?: number }) {
  const all = marksOf(n, thick);
  const k = part <= 0 ? 0 : part >= 1 ? all.length : Math.min(all.length - 1, Math.floor((part * n) / 2) + 1);
  return (
    <svg className="marks" viewBox="-50 -50 100 100" strokeWidth={((Math.PI * (50 - thick / 2)) / n).toFixed(2)} aria-hidden>
      <path d={all.slice(k).join('')} />{k > 0 && <path d={all.slice(0, k).join('')} className="on" />}
    </svg>
  );
}

/** The hundred marks of the table laid out straight. */
const STRAIGHT = Array.from({ length: 100 }, (_, i) => (i % 10 === 0 || i % 10 === 9 ? `M${i * 10 + 5} 0V14` : `M${i * 10 + 5} 3V11`)).join('');
const Row = ({ className }: { className?: string }) => <svg viewBox="0 0 1000 14" preserveAspectRatio="none" className={className}><path d={STRAIGHT} strokeWidth="4" /></svg>;
/** How far something is: the table's hundred marks as a ruler, lit from the left. `p` goes from 0 to 1. Only slides, so it costs nothing to follow every card. */
export function Ruler({ p: part }: { p: number }) {
  const n = part <= 0 ? 0 : part >= 1 ? 100 : Math.min(99, Math.max(1, Math.round(part * 100)));
  return <span className="ruler" style={{ '--off': `${n - 100}%` } as CSSProperties} aria-hidden><Row /><span><span><Row className="on" /></span></span></span>;
}
