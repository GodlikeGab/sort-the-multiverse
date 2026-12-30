import { Guard } from './bits';
import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from 'react';

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const isSheet = () => typeof matchMedia === 'function' && matchMedia('(max-width: 700px)').matches;

/** Closes the sheet around a component the way ✕ does, exit included. */
const SheetClose = createContext<() => void>(() => {});
export const useSheetClose = () => useContext(SheetClose);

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
  const closing = useRef(false), leaving = useRef(0);
  // The touch that opened this sheet may still have its click to come (a card let go, a long hold):
  // that click is not meant for what now lies under the finger. And a press that began in the sheet
  // (selecting text) does not close it by ending outside.
  const born = useRef(performance.now());
  const began = useRef<'sheet' | 'outside' | null>(null);

  const close = useCallback(() => {
    if (closing.current) return;
    const b = back.current;
    if (!b || reduced()) { latest.current(); return; }
    closing.current = true;
    b.setAttribute('data-closing', '');
    leaving.current = window.setTimeout(() => {
      latest.current();
      // Still here (the parent kept the sheet open): show it again.
      closing.current = false;
      b.removeAttribute('data-closing');
      if (sheet.current) { sheet.current.style.transition = ''; sheet.current.style.transform = ''; }
    }, 190);
  }, []);
  // Another sheet has taken its place while it was on its way out: what this one would still say closes that one.
  useEffect(() => () => window.clearTimeout(leaving.current), []);

  // The sheet takes the focus (screen readers, keyboards) unless something in it already has it.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    if (!sheet.current?.contains(before)) sheet.current?.focus({ preventScroll: true });
    return () => { if (keyed.current && before?.isConnected) before.focus({ preventScroll: true }); };
  }, []);
  const keyed = useRef(false);

  // Named after its first heading (or `data-sheet`), so that a screen reader says what has opened, also when it loads late.
  useEffect(() => {
    const m = sheet.current;
    if (!m) return;
    const name = () => {
      const h = m.querySelector('[data-sheet], h1, h2, h3');
      const t = h?.getAttribute('data-sheet') || h?.textContent?.trim();
      if (t && t !== m.getAttribute('aria-label')) m.setAttribute('aria-label', t);
    };
    name();
    const o = new MutationObserver(name);
    o.observe(m, { childList: true, subtree: true });
    return () => o.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      // A sheet over a sheet: only the one on top closes.
      const open = document.querySelectorAll('.backdrop');
      if (open[open.length - 1] === back.current) { keyed.current = true; close(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [close]);

  // Pull down to close (phone sheets): only from the top of the sheet's scroll, never from a text box.
  useEffect(() => {
    const m = sheet.current;
    if (!m || !isSheet() || reduced()) return;
    let x0 = 0, y0 = 0, t0 = 0, dy = 0, state: 0 | 1 | 2 = 0, finger = 0;
    const mine = (l: TouchList) => Array.from(l).find((t) => t.identifier === finger);
    const back = () => { m.style.transition = 'transform 0.38s cubic-bezier(0.34, 1.4, 0.5, 1)'; m.style.transform = ''; };
    const start = (e: TouchEvent) => {
      // Another finger changes nothing: the sheet hangs on the first. One whose end was never told (what it touched has gone) lets go now.
      if (state === 2) { if (e.touches.length > 1) return; back(); }
      state = 0;
      if (e.touches.length !== 1 || m.scrollTop > 0 || closing.current) return;
      if ((e.target as Element).closest('input, textarea, select, [contenteditable], .no-drag')) return;
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = performance.now(); dy = 0; state = 1; finger = e.touches[0].identifier;
    };
    const move = (e: TouchEvent) => {
      const t = mine(e.touches);
      if (!state || !t) return;
      const ddx = t.clientX - x0, ddy = t.clientY - y0;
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
    const end = (e: TouchEvent) => {
      if (!mine(e.changedTouches)) return;
      if (state === 2) {
        const speed = dy / Math.max(1, performance.now() - t0);
        // Its exit (`sheet-away`) says only where it goes: it begins where the finger has let go.
        if (dy > 110 || (dy > 30 && speed > 0.55)) close();
        else back();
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
    <div className="backdrop" ref={back}
      onPointerDownCapture={(e) => { began.current = e.target === e.currentTarget ? 'outside' : 'sheet'; }}
      onClickCapture={(e) => { if (e.detail && !began.current && performance.now() - born.current < 700) e.stopPropagation(); }}
      onClick={() => { if (began.current !== 'sheet') close(); }}>
      <div ref={sheet} className={`modal ${narrow ? 'narrow' : ''}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" tabIndex={-1}>
        <div className="sheet-top">
          <div className="sheet-bar" />
          <button className="btn ghost sm close" onClick={close} aria-label="Close"><i className="ink" data-ico="cross" aria-hidden /></button>
        </div>
        <SheetClose.Provider value={close}><Guard of="sheet">{children}</Guard></SheetClose.Provider>
      </div>
    </div>
  );
}
