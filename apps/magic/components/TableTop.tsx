import { useId, type CSSProperties, type ReactNode } from 'react';
import { Turnable } from '../../../shared/Solid';

const at = (deg: number, r: number) => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r] as const;
const p = ([x, y]: readonly [number, number]) => `${x.toFixed(2)} ${y.toFixed(2)}`;
/** A hundred marks, every tenth longer: fifty up each side, from the front of the table to the back. */
const MARKS = Array.from({ length: 100 }, (_, i) => { const long = i % 10 === 0 || i % 10 === 9, a = i * 3.6 + 91.8; return `M${p(at(a, long ? 80 : 83))}L${p(at(a, long ? 93.5 : 90.5))}`; }).join('');
/** The rosette cut into the middle: circles that all pass through its centre. */
const ROSE = Array.from({ length: 18 }, (_, i) => { const [x, y] = at(i * 20, 34); return `M${(x - 34).toFixed(2)} ${y.toFixed(2)}a34 34 0 1 0 68 0a34 34 0 1 0 -68 0`; }).join('');
const RINGS = [100, 96.5, 77, 73.5, 34];

/** The stones set for the colours of a deck, in their usual order. */
const STONE: Record<string, [string, string]> = { W: ['#fffbe2', '#e8d48a'], U: ['#8fd2ff', '#1172e0'], B: ['#c9b3e8', '#4d3478'], R: ['#ff9d7d', '#e2341c'], G: ['#8df2ae', '#149a4c'] };

/** Lines cut into stone: the groove in shadow, its lower lip in light. */
const Cut = ({ d, w = 0.9 }: { d: string; w?: number }) => <><path d={d} className="tt-lip" strokeWidth={w} transform="translate(0 0.9)" /><path d={d} className="tt-groove" strokeWidth={w} /></>;
const ring = (r: number) => `M${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

interface Top { lit?: number | null; colors?: string[]; done?: boolean }

/**
 * The engraved table the cards of a page stand on: dark stone as seen from a chair, a hundred marks
 * cut round it and a rosette in the middle. `lit` lights that many of the marks (today's decisions,
 * a round's share, the days until a set); the colours of the deck are stones set in the front of it.
 * `flat` is the same table seen from above. The lights are a picture of their own, so that only they
 * are drawn again while they move.
 */
export function TableTop({ lit, colors = [], done, flat }: Top & { flat?: boolean }) {
  const id = useId();
  const stones = flat ? [] : Object.keys(STONE).filter((c) => colors.includes(c));
  const n = Math.round(Math.max(0, Math.min(100, lit ?? 0)));
  return (
    <span className={`tabletop ${flat ? 'flat' : ''} ${done ? 'done' : ''}`} aria-hidden>
      <span>
        <svg viewBox="-112 -112 224 224">
          <defs>
            <radialGradient id={`${id}s`} cx="0.4" cy="0.16" r="0.92"><stop offset="0" stopColor="#3b484d" /><stop offset="0.38" stopColor="#1c2528" /><stop offset="1" stopColor="#090d0f" /></radialGradient>
            <linearGradient id={`${id}r`} x1="0.1" y1="0" x2="0.9" y2="1"><stop offset="0" stopColor="#dbe9ed" stopOpacity="0.62" /><stop offset="0.5" stopColor="#dbe9ed" stopOpacity="0.12" /><stop offset="1" stopColor="#dbe9ed" stopOpacity="0.5" /></linearGradient>
            <radialGradient id={`${id}d`}><stop offset="0" stopColor="#000" stopOpacity="0.86" /><stop offset="0.55" stopColor="#000" stopOpacity="0.5" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
            {stones.map((c) => <radialGradient key={c} id={`${id}${c}`} cx="0.42" cy="0.26" r="0.8"><stop offset="0" stopColor={STONE[c][0]} /><stop offset="1" stopColor={STONE[c][1]} /></radialGradient>)}
            {stones.map((c) => <radialGradient key={c} id={`${id}g${c}`}><stop offset="0.3" stopColor={STONE[c][1]} stopOpacity="0.55" /><stop offset="1" stopColor={STONE[c][1]} stopOpacity="0" /></radialGradient>)}
          </defs>
          {!flat && <circle cy="11" r="106" className="tt-edge" />}
          <circle r="106" fill={`url(#${id}s)`} />
          <circle r="105.4" fill="none" stroke={`url(#${id}r)`} strokeWidth="1.3" />
          <Cut d={ROSE} w={0.5} />
          {RINGS.map((r) => <Cut key={r} d={ring(r)} w={r === 77 || r === 96.5 ? 1.3 : 0.6} />)}
          <Cut d={MARKS} w={1.5} />
          {stones.map((c, i) => {
            const [x, y] = at(90 + ((stones.length - 1) / 2 - i) * 15, 65);
            return <g key={c} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}><circle r="17" fill={`url(#${id}g${c})`} /><circle r="7" className="tt-set" /><circle r="5.5" fill={`url(#${id}${c})`} /><ellipse cx="-1.4" cy="-2.2" rx="2.2" ry="1.3" fill="#fff" opacity="0.75" /></g>;
          })}
          {flat ? <circle r="70" fill={`url(#${id}d)`} /> : <ellipse cy="3" rx="74" ry="34" fill={`url(#${id}d)`} />}
        </svg>
        {n > 0 && (
          <svg viewBox="-112 -112 224 224" className="tt-lit">
            <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="-112" y="-112" width="224" height="224">
              <path d="M0 87A87 87 0 0 1 0 -87" pathLength="50" className="tt-sweep" style={{ '--n': Math.ceil(n / 2) } as CSSProperties} />
              <path d="M0 87A87 87 0 0 0 0 -87" pathLength="50" className="tt-sweep" style={{ '--n': Math.floor(n / 2) } as CSSProperties} />
            </mask>
            <g mask={`url(#${id}m)`}><path d={MARKS} strokeWidth="5" opacity="0.26" /><path d={MARKS} strokeWidth="1.7" /></g>
          </svg>
        )}
      </span>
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
    <Turnable label="the sign of the set" className="set-sign" enter={-110}>
      <span className="solid">{cast}<span className="mirror" aria-hidden><span className="solid-scene">{cast}</span></span></span>
    </Turnable>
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
  const mark = (k: number) => { const a = 90 + (k * 360) / n; return `M${p(at(a, 50 - thick))}L${p(at(a, 50))}`; };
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
