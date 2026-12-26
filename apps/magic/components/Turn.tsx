import { useEffect, useRef, type ReactNode } from 'react';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The spring that brings a side to the front (per millisecond): a little short of critical, it passes its place once, by a hair. */
const PULL = 0.0094, SOFT = 0.8, REST = 900, FRAMES = 36;
const WAVE = PULL * Math.sqrt(1 - SOFT * SOFT);
/** Where it is after `t`, and how fast it goes, from `x` degrees off its place at `v` degrees a millisecond. */
const spring = (x: number, v: number, t: number) => {
  const e = Math.exp(-SOFT * PULL * t), b = (v + SOFT * PULL * x) / WAVE, c = Math.cos(WAVE * t), s = Math.sin(WAVE * t);
  return [e * (x * c + b * s), e * ((b * WAVE - SOFT * PULL * x) * c - (x * WAVE + SOFT * PULL * b) * s)] as const;
};
const back = (t: number) => Math.round(Math.abs(t) / 180) % 2 === 1;

type Look = (t: number) => { transform: string; opacity?: string };
/** What moves in it when it stands at `t` degrees: every solid, and the light on a foil. */
function parts(el: HTMLElement): [HTMLElement, Look][] {
  const out: [HTMLElement, Look][] = [];
  el.querySelectorAll<HTMLElement>('.solid-body').forEach((b) => out.push([b, (t) => ({ transform: `translateZ(calc(var(--z) / -2)) rotateY(${t.toFixed(2)}deg)` })]));
  el.querySelectorAll<HTMLElement>('.foil > b').forEach((b) => out.push([b, (t) => { const n = Math.sin((t * Math.PI) / 180); return { transform: `translateX(${(-n * 50).toFixed(2)}%)`, opacity: (0.45 + 0.5 * Math.abs(n)).toFixed(3) }; }]));
  return out;
}

/**
 * Something you can take in your hand (a deck, a card, the sign of a set): drag it sideways and it turns
 * with the finger, let go and it settles on the side that is nearer; a tap turns it over, or does what
 * `onTap` says. It comes in turning once (`enter`, degrees). Never in the way of scrolling, or of pulling
 * a sheet down. Letting go hands the browser prepared frames, so nothing the page does can hold it up.
 */
export function Turn({ children, label, enter = 0, className = '', onTap, turned, onTurn }: {
  children: ReactNode; /** What the other side is ("the back of the card"); with `onTap`, what a tap does. */ label: string; enter?: number; className?: string;
  /** A tap does this instead of turning it over. */ onTap?: () => void;
  /** Its back shows: for a page with a button that turns it too. */ turned?: boolean; onTurn?: (back: boolean) => void;
}) {
  const el = useRef<HTMLButtonElement>(null);
  const s = useRef({ t: 0, to: 0, go: null as null | { x: number; v: number; t0: number; runs: Animation[] }, x: 0, y: 0, at: 0, speed: 0, on: false, moved: false });
  const put = (t: number) => {
    const q = s.current;
    q.t = t;
    if (!el.current) return;
    for (const [part, look] of parts(el.current)) Object.assign(part.style, look(t));
    if (!onTap) el.current.setAttribute('aria-pressed', String(back(q.to)));
  };
  /** Caught where it is now. */
  const stop = () => {
    const q = s.current, g = q.go;
    if (!g) return;
    const t = performance.now() - g.t0;
    q.go = null;
    put(t >= REST ? q.to : q.to + spring(g.x, g.v, t)[0]);
    g.runs.forEach((a) => a.cancel());
  };
  const settle = (to: number, v = 0) => {
    stop();
    const q = s.current, other = back(to) !== back(q.to), x = q.t - to;
    q.to = to;
    if (other) onTurn?.(back(to));
    put(to);
    if (still() || !el.current || (Math.abs(x) < 0.05 && !v)) return;
    const ts = Array.from({ length: FRAMES + 1 }, (_, k) => (k === FRAMES ? to : to + spring(x, v, (k * REST) / FRAMES)[0]));
    q.go = { x, v, t0: performance.now(), runs: parts(el.current).map(([part, look]) => part.animate(ts.map(look) as Keyframe[], { duration: REST, easing: 'linear' })) };
  };
  useEffect(() => {
    if (enter && !still()) { put(enter); settle(0); }
    // Once, when it appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (turned != null && turned !== back(s.current.to)) settle(s.current.to + (turned ? 180 : -180), turned ? 0.26 : -0.26);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turned]);
  return (
    <button ref={el} type="button" className={`turnable ${className}`} aria-label={onTap ? label : `Turn over: ${label}`} aria-pressed={onTap ? undefined : false}
      onPointerDown={(e) => { const q = s.current; if (!e.isPrimary) return; q.x = e.clientX; q.y = e.clientY; q.on = true; q.moved = false; q.at = e.timeStamp; q.speed = 0; }}
      onPointerMove={(e) => {
        const q = s.current;
        if (e.pointerType === 'mouse' && !e.buttons) q.on = false; // let go outside
        if (!q.on || !e.isPrimary) return;
        const dx = e.clientX - q.x;
        if (!q.moved) {
          if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(e.clientY - q.y)) return;
          q.moved = true; stop();
          try { el.current!.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ }
        }
        const d = dx * 0.72;
        q.speed = d / Math.max(8, e.timeStamp - q.at);
        q.x = e.clientX; q.at = e.timeStamp; put(q.t + d);
      }}
      onPointerUp={(e) => { const q = s.current; if (!e.isPrimary || !q.on) return; q.on = false; if (!q.moved) return; const v = e.timeStamp - q.at > 90 ? 0 : Math.max(-0.9, Math.min(0.9, q.speed)); settle(Math.round((q.t + Math.max(-120, Math.min(120, v * 220))) / 180) * 180, v); }}
      onPointerCancel={() => { const q = s.current; q.on = false; if (q.moved) settle(Math.round(q.t / 180) * 180); }}
      onClick={() => { const q = s.current; if (q.moved) { q.moved = false; return; } if (onTap) return onTap(); settle(Math.round(q.to / 180) * 180 + 180, 0.26); }}>
      {children}
    </button>
  );
}
