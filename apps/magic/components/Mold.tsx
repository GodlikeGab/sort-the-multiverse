import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import basin from '../iron/basin.webp';
import cardMold from '../iron/card.webp';
import mold from '../iron/mold.webp';
import { inFour } from '../pour';
import { light, type Fire, type Rgb } from '../molten';
import { Turn } from './Turn';

/** The light of each colour of mana, for a line about its lands, and as it burns (molten.ts). */
export const LAND_LIGHT: Record<string, string> = { W: '#e8d9a4', U: '#5b9fe0', B: '#a08cc4', R: '#e0785c', G: '#6dbb87', C: '#aeb7ba' };
const BURNS: Record<string, Rgb> = { W: [0.98, 0.78, 0.42], U: [0.14, 0.46, 1], B: [0.5, 0.26, 0.86], R: [1, 0.25, 0.07], G: [0.13, 0.7, 0.3], C: [0.62, 0.72, 0.76] };
/** The flames of a deck, in its colours from left to right; without one, or before it is known, the forge's own. */
export const flamesOf = (colors?: string[]): Rgb[] => 'WUBRG'.split('').filter((c) => colors?.includes(c)).map((c) => BURNS[c]);
export const metalOf = (c: string): Rgb => BURNS[c] ?? BURNS.C;

/** A canvas with fire on it (molten.ts draws). */
export function Burning({ className, ...fire }: Fire & { className: string }) {
  const el = useRef<HTMLCanvasElement>(null), lit = useRef<ReturnType<typeof light> | null>(null), now = useRef(fire);
  now.current = fire;
  useEffect(() => { const l = (lit.current = light(el.current!, now.current)); return () => { lit.current = null; l.out(); }; }, []);
  const key = JSON.stringify(fire), first = useRef(key);
  useEffect(() => { if (key !== first.current) { first.current = key; lit.current?.set(now.current); } }, [key]);
  return <canvas ref={el} className={className} aria-hidden />;
}

interface Poured { /** How full each channel is (`pourOf`). */ pour?: number[]; /** Or a count, of a hundred. */ lit?: number | null }
const full = ({ pour, lit }: Poured) => pour ?? inFour(lit);

/** What the cards of a page stand on: a mold of black iron with four channels, and the metal in them. */
export const Mold = ({ still, ...x }: Poured & { still?: boolean }) => <span className="mold" aria-hidden><img src={mold} alt="" draggable={false} /><Burning className="molten" kind="mold" pour={full(x)} still={still} /></span>;
/** How far up behind it the fire begins (molten.ts). */
export const FAR = 0.17;
/** Something standing on it: a deck, the sign of a set. `burn` are the flames behind it, and how high they stand. */
export const OnMold = ({ children, burn, high = 0.5, ...x }: Poured & { burn?: Rgb[]; high?: number; children: ReactNode }) => <div className="on-mold recede">{burn && <Burning className="flames" kind="fire" hues={burn} high={high} lift={FAR} />}<Mold {...x} />{children}</div>;
/** A card lying in a mold of its own shape. */
export const InMold = ({ children, burn, high = 0.5, ...x }: Poured & { burn?: Rgb[]; high?: number; children: ReactNode }) => (
  <div className="in-mold recede">
    {burn && <Burning className="flames" kind="fire" hues={burn} high={high} />}
    <span className="mold flat" aria-hidden><img src={cardMold} alt="" draggable={false} /><Burning className="molten" kind="card" pour={full(x)} /></span>
    {children}
  </div>
);
/** A figure with one wide channel round it: from the front up, `lit` of a hundred; from the back down, `back` of another metal. */
export const Basin = ({ lit = 100, hue, back = 0, backHue, className = '', children }: { lit?: number; hue?: Rgb; back?: number; backHue?: Rgb; className?: string; children: ReactNode }) => (
  <span className={`basin ${className}`}>
    <span className="mold flat" aria-hidden><img src={basin} alt="" draggable={false} /><Burning className="molten" kind="basin" pour={[lit / 100]} hue={hue} back={back / 100} backHue={backHue} /></span>
    <span>{children}</span>
  </span>
);

/** One of the colours, for a line about its lands. */
export const Gem = ({ c }: { c: string }) => <i className="gem" style={{ '--c': LAND_LIGHT[c] } as CSSProperties} aria-hidden />;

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


const ROUND = 2 * Math.PI * 44;
/** A small ring that fills up both sides from its foot; `p` goes from 0 to 1. */
export const Ring = ({ p }: { p: number }) => (
  <svg className="ring" viewBox="-50 -50 100 100" aria-hidden>
    <circle r="44" />{p > 0 && <circle r="44" className="on" strokeDasharray={`${(Math.min(1, p) * ROUND).toFixed(1)} ${ROUND}`} transform={`rotate(${(90 - Math.min(1, p) * 180).toFixed(1)})`} />}
  </svg>
);
/** How far something is: metal running along a channel. Only slides, so it costs nothing to follow every card. */
export const Channel = ({ p }: { p: number }) => <span className="channel" style={{ '--off': `${(Math.max(0, Math.min(1, p)) * 100 - 100).toFixed(2)}%` } as CSSProperties} aria-hidden><i /></span>;
/** One channel with several things in it, side by side: how many of a hundred, and in what colour. */
export const Split = ({ parts }: { parts: [number, string][] }) => <span className="channel alloy" aria-hidden>{parts.map(([n, c], i) => n > 0 && <i key={i} className={c === 'transparent' ? 'empty' : undefined} style={{ flexGrow: n, '--c': c } as CSSProperties} />)}</span>;
