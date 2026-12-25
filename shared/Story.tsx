import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** One screen of a story: its light, the scene behind it, what it says, and how long it stays (ms). */
export interface Page { key: string; glow?: string; art?: string | null; back?: ReactNode; ms?: number; body: ReactNode }

/**
 * A story told one full screen at a time (December 2026: the week, a year of games, a finished
 * round). It moves on by itself; tap the right side to skip ahead, the left to go back, hold to
 * read longer, pull down or press ✕ to leave. With reduced motion it only moves when tapped, and
 * the last screen always waits.
 */
export function Story({ pages, label, onClose }: { pages: Page[]; label: string; onClose: () => void }) {
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const calm = useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches).current;
  const box = useRef<HTMLDivElement>(null);
  const down = useRef<{ x: number; y: number; t: number } | null>(null);
  const n = pages.length;
  const go = useCallback((d: number) => setAt((i) => Math.max(0, Math.min(n - 1, i + d))), [n]);
  const p = pages[Math.min(at, n - 1)];

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', key, true);
    const was = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; // the page underneath stays put
    box.current?.focus({ preventScroll: true });
    return () => { window.removeEventListener('keydown', key, true); document.body.style.overflow = was; };
  }, [go, onClose]);

  if (!p) return null;
  const inside = (e: { target: EventTarget }) => !!(e.target as Element).closest('button, a, input, canvas');
  return createPortal(
    <div ref={box} className={`story ${held ? 'held' : ''}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} style={{ '--glow': p.glow ?? '#22e3ff' } as CSSProperties}
      onPointerDown={(e) => { if (inside(e)) return; down.current = { x: e.clientX, y: e.clientY, t: performance.now() }; setHeld(true); }}
      onPointerCancel={() => { down.current = null; setHeld(false); }}
      onPointerUp={(e) => {
        const d = down.current;
        down.current = null;
        setHeld(false);
        if (!d) return;
        const dx = e.clientX - d.x, dy = e.clientY - d.y;
        if (dy > 80 && dy > Math.abs(dx)) return onClose();
        if (Math.abs(dx) > 50) return go(dx < 0 ? 1 : -1);
        if (performance.now() - d.t < 350 && Math.abs(dy) < 20) go(e.clientX < window.innerWidth * 0.33 ? -1 : 1);
      }}>
      {p.art && <span className="story-art" key={`a${p.key}`} style={{ backgroundImage: `url("${p.art}")` }} aria-hidden />}
      <span className="story-glow" aria-hidden />
      {p.back && <div className="story-back" key={`b${p.key}`} aria-hidden>{p.back}</div>}
      <div className="story-bars" aria-hidden>
        {pages.map((x, i) => (
          <i key={x.key}>
            <u key={`${i === at}`} className={i < at ? 'done' : i === at ? (calm || i === n - 1 ? 'done' : 'now') : ''} style={i === at ? { animationDuration: `${x.ms ?? 5200}ms` } : undefined} onAnimationEnd={() => go(1)} />
          </i>
        ))}
      </div>
      <button type="button" className="round story-x" aria-label="Close" onClick={onClose}><i className="ink" data-ico="cross" aria-hidden /></button>
      <div className="story-body" key={p.key} aria-live="polite">{p.body}</div>
      <div className="story-nav">
        <button type="button" aria-label="Back" disabled={at === 0} onClick={() => go(-1)}><i className="go back" aria-hidden /></button>
        <span>{at + 1} of {n}</span>
        <button type="button" aria-label="Next" disabled={at === n - 1} onClick={() => go(1)}><i className="go" aria-hidden /></button>
      </div>
    </div>,
    document.body,
  );
}
