import { useRef, type PointerEvent, type ReactNode } from 'react';

/**
 * A picture you can hold (December 2026): press a corner and it tips that way like a real card, with
 * a light that follows the finger; let go and it springs back. `foil` adds a rainbow sheen that
 * moves with the tilt. Decoration only: it never stops a scroll, a tap or a sheet being pulled down.
 */
export function Tilt({ children, className = '', foil = false }: { children: ReactNode; className?: string; foil?: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  const move = (e: PointerEvent) => {
    const d = el.current;
    if (!d || (e.pointerType === 'mouse' && e.type === 'pointerdown')) return;
    const r = d.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    d.style.cssText = `--ry:${((x - 0.5) * 30).toFixed(1)}deg;--rx:${((0.5 - y) * 26).toFixed(1)}deg;--gx:${(x * 100).toFixed(0)}%;--gy:${(y * 100).toFixed(0)}%`;
    d.setAttribute('data-tilt', '');
  };
  const rest = () => { const d = el.current; if (d) { d.removeAttribute('data-tilt'); d.style.cssText = ''; } };
  return (
    <div ref={el} className={`tilt ${foil ? 'foil' : ''} ${className}`} onPointerDown={move} onPointerMove={move} onPointerUp={rest} onPointerCancel={rest} onPointerLeave={rest}>
      {children}
      <i className="tilt-glare" aria-hidden />
    </div>
  );
}
