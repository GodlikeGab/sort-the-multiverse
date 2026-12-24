import { useCallback, useEffect, useRef, type ReactNode } from 'react';

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const isSheet = () => typeof matchMedia === 'function' && matchMedia('(max-width: 700px)').matches;

/**
 * A sheet over the page (a bottom sheet on a phone); Escape, ✕ or a tap outside closes it, and on a
 * phone it can also be pulled down to close. Closing plays a short exit before `onClose` runs. Only
 * attributes and inline styles React does not manage are touched (data-closing, style.transform).
 */
export function Modal({ onClose, children, narrow }: { onClose: () => void; children: ReactNode; narrow?: boolean }) {
  const back = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const latest = useRef(onClose);
  latest.current = onClose;
  const closing = useRef(false);

  const close = useCallback(() => {
    if (closing.current) return;
    const b = back.current;
    if (!b || reduced()) { latest.current(); return; }
    closing.current = true;
    b.setAttribute('data-closing', '');
    window.setTimeout(() => {
      latest.current();
      // Still here (the parent kept the sheet open): show it again.
      closing.current = false;
      b.removeAttribute('data-closing');
      if (sheet.current) { sheet.current.style.transition = ''; sheet.current.style.transform = ''; }
    }, 190);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      // A sheet over a sheet: only the one on top closes.
      const open = document.querySelectorAll('.backdrop');
      if (open[open.length - 1] === back.current) close();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [close]);

  // Pull down to close (phone sheets): only from the top of the sheet's scroll, never from a text box.
  useEffect(() => {
    const m = sheet.current;
    if (!m || !isSheet() || reduced()) return;
    let x0 = 0, y0 = 0, t0 = 0, dy = 0, state: 0 | 1 | 2 = 0;
    const start = (e: TouchEvent) => {
      state = 0;
      if (e.touches.length !== 1 || m.scrollTop > 0 || closing.current) return;
      if ((e.target as Element).closest('input, textarea, select, [contenteditable], .no-drag')) return;
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = performance.now(); dy = 0; state = 1;
    };
    const move = (e: TouchEvent) => {
      if (!state) return;
      const ddx = e.touches[0].clientX - x0, ddy = e.touches[0].clientY - y0;
      if (state === 1) {
        if (Math.abs(ddx) < 8 && Math.abs(ddy) < 8) return;
        if (ddy > 0 && ddy > Math.abs(ddx) * 1.4 && m.scrollTop <= 0) {
          state = 2; m.style.transition = 'none'; m.style.animation = 'none';
        } else { state = 0; return; }
      }
      e.preventDefault();
      dy = Math.max(0, ddy);
      // A little resistance, like a real sheet.
      m.style.transform = `translateY(${dy < 60 ? dy : 60 + (dy - 60) * 0.85}px)`;
    };
    const end = () => {
      if (state === 2) {
        const speed = dy / Math.max(1, performance.now() - t0);
        if (dy > 110 || (dy > 30 && speed > 0.55)) {
          m.style.transition = 'transform 0.2s cubic-bezier(0.4, 0, 1, 1)';
          m.style.transform = `translateY(${m.offsetHeight + 40}px)`;
          close();
        } else {
          m.style.transition = 'transform 0.38s cubic-bezier(0.34, 1.4, 0.5, 1)';
          m.style.transform = '';
        }
      }
      state = 0;
    };
    m.addEventListener('touchstart', start, { passive: true });
    m.addEventListener('touchmove', move, { passive: false });
    m.addEventListener('touchend', end);
    m.addEventListener('touchcancel', end);
    return () => {
      m.removeEventListener('touchstart', start);
      m.removeEventListener('touchmove', move);
      m.removeEventListener('touchend', end);
      m.removeEventListener('touchcancel', end);
    };
  }, [close]);

  return (
    <div className="backdrop" ref={back} onClick={close}>
      <div ref={sheet} className={`modal ${narrow ? 'narrow' : ''}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <button className="btn ghost sm close" onClick={close} aria-label="Close">✕</button>
        {children}
      </div>
    </div>
  );
}
