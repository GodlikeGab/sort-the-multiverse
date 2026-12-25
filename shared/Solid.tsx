import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

/**
 * A box with six sides (December 2026): a game's case, a deck's box. It faces you at rest. A row can
 * turn it by setting `--t` (an angle) on it or on anything around it; `Turnable` lets a finger do it.
 * `--z` is its depth; its floor shows it upside down when `mirror` is on. The sides are plain
 * elements: `front` and `back` as large as the box, `left` and `right` as wide as `--z`, `top` as high.
 */
export interface Sides { front: ReactNode; back?: ReactNode; left?: ReactNode; right?: ReactNode; top?: ReactNode }
const Body = ({ front, back, left, right, top }: Sides) => (
  <span className="solid-body">
    <span className="s-front">{front}</span>
    {back && <span className="s-back">{back}</span>}
    {left && <span className="s-left">{left}</span>}
    {right && <span className="s-right">{right}</span>}
    {top && <span className="s-top">{top}</span>}
  </span>
);
export function Solid({ sides, mirror, className = '', style }: { sides: Sides; mirror?: boolean; className?: string; style?: CSSProperties }) {
  return (
    <span className={`solid ${className}`} style={style}>
      <Body {...sides} />
      {mirror && <span className="mirror" aria-hidden><span className="solid-scene"><Body {...sides} top={undefined} /></span></span>}
    </span>
  );
}

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/**
 * Holds a solid you can take in your hand: drag it sideways and it turns with the finger, let go and it
 * settles on the side that is nearer; a tap turns it over. It comes in turning once (`enter`, degrees).
 * `--n` is the sine of its angle, for light that runs over it (`.foil-run` in ui.css).
 * Never in the way of scrolling, or of pulling a sheet down.
 */
export function Turnable({ children, label, enter = 0, className = '', onTap, turned, onTurn }: {
  children: ReactNode; /** What the other side is ("the back of the case"); with `onTap`, what a tap does. */ label: string; enter?: number; className?: string;
  /** A tap does this instead of turning it over. */ onTap?: () => void;
  /** Its back shows: for a page with a button that turns it too. */ turned?: boolean; onTurn?: (back: boolean) => void;
}) {
  const el = useRef<HTMLButtonElement>(null);
  const s = useRef({ t: 0, v: 0, to: 0, raf: 0, x: 0, y: 0, on: false, moved: false, last: 0 });
  const back = (t: number) => Math.round(Math.abs(t) / 180) % 2 === 1;
  const put = () => { const b = el.current; if (!b) return; b.style.setProperty('--t', `${s.current.t.toFixed(2)}deg`); b.style.setProperty('--n', Math.sin((s.current.t * Math.PI) / 180).toFixed(3)); if (!onTap) b.setAttribute('aria-pressed', String(back(s.current.to))); };
  const settle = (to: number, v = 0) => {
    const q = s.current, side = back(to) !== back(q.to);
    q.to = to; q.v = v;
    if (side) onTurn?.(back(to));
    cancelAnimationFrame(q.raf);
    if (still()) { q.t = to; put(); return; }
    let at = performance.now();
    // A spring a little short of critical: it passes its place once, by a hair.
    const step = (now: number) => {
      const dt = Math.min(0.032, (now - at) / 1000); at = now;
      q.v += (-88 * (q.t - q.to) - 15 * q.v) * dt;
      q.t += q.v * dt;
      if (Math.abs(q.t - q.to) < 0.05 && Math.abs(q.v) < 1) { q.t = q.to; put(); return; }
      put(); q.raf = requestAnimationFrame(step);
    };
    q.raf = requestAnimationFrame(step);
  };
  useEffect(() => {
    const q = s.current;
    if (enter && !still()) { q.t = enter; put(); settle(0); }
    return () => cancelAnimationFrame(q.raf);
    // Once, when it appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (turned != null && turned !== back(s.current.to)) settle(s.current.to + (turned ? 180 : -180), turned ? 260 : -260);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turned]);
  return (
    <button ref={el} type="button" className={`turnable ${className}`} aria-label={onTap ? label : `Turn over: ${label}`} aria-pressed={onTap ? undefined : false}
      onPointerDown={(e) => { const q = s.current; q.x = e.clientX; q.y = e.clientY; q.on = true; q.moved = false; q.last = performance.now(); }}
      onPointerMove={(e) => {
        const q = s.current;
        if (!q.on) return;
        const dx = e.clientX - q.x;
        if (!q.moved) {
          if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(e.clientY - q.y)) return;
          q.moved = true; cancelAnimationFrame(q.raf);
          try { el.current!.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ }
        }
        const now = performance.now(), d = dx * 0.72;
        q.v = d / Math.max(0.008, (now - q.last) / 1000);
        q.t += d; q.x = e.clientX; q.last = now; put();
      }}
      onPointerUp={() => { const q = s.current; q.on = false; if (q.moved) settle(Math.round((q.t + Math.max(-120, Math.min(120, q.v * 0.22))) / 180) * 180, Math.max(-900, Math.min(900, q.v))); }}
      onPointerCancel={() => { const q = s.current; q.on = false; if (q.moved) settle(Math.round(q.t / 180) * 180); }}
      onClick={() => { const q = s.current; if (q.moved) { q.moved = false; return; } if (onTap) return onTap(); settle(Math.round(q.to / 180) * 180 + 180, 260); }}>
      {children}
    </button>
  );
}
