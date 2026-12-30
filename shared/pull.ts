import { useEffect, useRef } from 'react';
import { play } from './sound';

/**
 * Pull down to refresh (December 2026), for pages that show news, scores or prices. A page calls
 * usePull(refresh); pulling it down from its very top draws a small ring in the header, in place of
 * the app's name, that fills with the pull; letting go past the mark runs the refresh while the ring
 * turns. The page itself is not moved (the phone's own bounce does that), and a sheet or a sideways
 * swipe never starts it.
 */
let current: (() => Promise<unknown>) | null = null;
let leave = () => {}; // another page is on screen: the ring of the last one goes
export function usePull(refresh: () => Promise<unknown>) {
  const latest = useRef(refresh);
  latest.current = refresh;
  useEffect(() => {
    const run = () => latest.current();
    current = run;
    return () => { if (current === run) { current = null; leave(); } };
  }, []);
}

export function initPull() {
  const GO = 92, LONGEST = 9000; // past that the ring stops turning; what is still coming shows up by itself
  let x0 = 0, y0 = 0, dy = 0, state: 0 | 1 | 2 = 0, finger = 0, busy = false;
  const mine = (l: TouchList) => Array.from(l).find((t) => t.identifier === finger);
  let ring: HTMLDivElement | null = null;
  const drop = () => { const r = ring; ring = null; if (!r) return; document.documentElement.removeAttribute('data-pull'); r.classList.add('gone'); window.setTimeout(() => r.remove(), 280); };
  leave = () => { busy = false; drop(); };
  document.addEventListener('touchstart', (e) => {
    if (state === 2) { if (e.touches.length > 1) return; drop(); } // another finger changes nothing; a pull whose end was never told (its part of the page went) is over
    state = 0;
    if (busy || !current || e.touches.length !== 1 || window.scrollY > 0) return;
    if (document.querySelector('.backdrop, .swipe-page')) return;
    if ((e.target as Element).closest?.('.dock, input, textarea, select, .no-drag')) return;
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dy = 0; state = 1; finger = e.touches[0].identifier;
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    const t = mine(e.touches);
    if (!state || !t) return;
    dy = t.clientY - y0;
    const dx = Math.abs(t.clientX - x0);
    if (state === 1) {
      if (dy < 14 && dx < 14) return;
      if (dy < 14 || dx > dy * 0.7 || window.scrollY > 0) { state = 0; return; }
      state = 2;
      ring = document.createElement('div');
      ring.className = 'pull-ring';
      ring.setAttribute('aria-hidden', 'true');
      document.body.appendChild(ring);
      document.documentElement.setAttribute('data-pull', '');
    }
    if (!ring) return;
    const far = Math.min(1, Math.max(0, (dy - 14) / (GO - 14)));
    const was = ring.hasAttribute('data-ready');
    ring.style.setProperty('--far', far.toFixed(3));
    if (far >= 1 !== was) { ring.toggleAttribute('data-ready', far >= 1); if (far >= 1) play('toggle'); }
  }, { passive: true });
  const end = (e: TouchEvent) => {
    if (!mine(e.changedTouches)) return; // another finger was lifted
    if (state === 2 && ring) {
      const run = current;
      if (dy >= GO && run) {
        busy = true;
        const at = performance.now(), mine = ring;
        ring.classList.add('busy');
        const over = () => { if (ring === mine) leave(); };
        void Promise.race([Promise.resolve().then(run).catch(() => {}), new Promise((ok) => window.setTimeout(ok, LONGEST))]).then(() => {
          // Long enough to be seen, even when the answer was already here.
          window.setTimeout(over, Math.max(0, 650 - (performance.now() - at)));
        });
      } else drop();
    }
    state = 0;
  };
  document.addEventListener('touchend', end);
  document.addEventListener('touchcancel', () => { state = 0; if (!busy) drop(); });
}
