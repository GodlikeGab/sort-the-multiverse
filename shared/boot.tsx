import { StrictMode, useEffect, useLayoutEffect, useRef, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, useLocation, useNavigationType } from 'react-router-dom';
import { initAutosave } from './autosave';
import { Guard } from './bits';
import { initDecor } from './decor';
import { initFly } from './fly';
import { initGlide } from './glide';
import { initStale, loadRest } from './later';
import { launch } from './launch';
import { initLeave } from './leave';
import { initPull } from './pull';
import { say } from './say';
import { justPlayed, play, unlockAudio } from './sound';
import { initViewport } from './viewport';
import './ui.css';

/**
 * Starts an app: offline shell, screen-size fixes, automatic backups, the app's own start-up work, then the page.
 * Each part by itself: one that this phone refuses is left out, and the app opens all the same.
 */
export function boot(app: ReactElement, inits: (() => void)[] = [], mark?: string) {
  // Offline app shell: lets the installed app open instantly, even without a connection.
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    const keep = () => void navigator.serviceWorker.register('./sw.js').catch(() => {});
    window.addEventListener('load', keep);
    window.setTimeout(keep, 5000); // a picture that hangs holds up `load`; asked twice, nothing happens the second time
  }
  for (const f of [initStale, initViewport, () => launch(mark), initGrain, initFeel, initFolds, initSnow, initEdgeBack, initPops, initDecor, initGlide, initFly, initLeave, initPull, initStorage, initAutosave, ...inits]) {
    try { f(); } catch (e) { console.error(e); }
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <HashRouter>
        <ScrollKeeper />
        <Guard of="app">{app}</Guard>
      </HashRouter>
    </StrictMode>,
  );
  loadRest();
}

/** Saving happens behind a tap that already looks done, so when the phone refuses it, the app says so. */
function initStorage() {
  window.addEventListener('stm:storage', (e) => say((e as CustomEvent<string>).detail, undefined, { ms: 8000 }));
}

/**
 * A fine grain for the light over a page (--grain in ui.css). Dark, soft light shows bands on an
 * OLED screen; a little noise in it hides them. Drawn here once, so it weighs nothing to download.
 */
function initGrain() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  if (!g) return;
  const px = g.createImageData(128, 128);
  for (let i = 0; i < px.data.length; i += 4) {
    px.data[i] = px.data[i + 1] = px.data[i + 2] = 255;
    px.data[i + 3] = Math.random() * 9;
  }
  g.putImageData(px, 0, 0);
  document.documentElement.style.setProperty('--grain', `url(${c.toDataURL()}) 0 0 / 128px`);
}

/**
 * Premium layer (December 2026): how presses feel on a touch screen. The browser's own :active
 * state fires the instant a finger lands, also when that finger is starting a scroll, so cards
 * shrank and rippled under a scrolling thumb (owner: "janky with touch"). On touch, a press is now
 * shown only once the finger has rested on a control for a moment without moving (data-pressed,
 * styled in ui.css), and let go the instant the page scrolls; the ripple plays when a tap
 * actually happens (finger lifted, no scroll) and is removed if the page moves. A mouse keeps the
 * browser's :active. Looping light effects pause while the page scrolls (html.scrolling).
 */
function initFeel() {
  const root = document.documentElement;
  // Where the focus is, is shown with a line only while someone moves about with keys: a phone can count what a script focuses (a sheet) as that.
  document.addEventListener('keydown', (e) => { if (/^(Tab|Escape|Arrow)/.test(e.key)) root.dataset.keys = ''; }, true);
  document.addEventListener('pointerdown', () => { delete root.dataset.keys; }, true);
  let pressed: HTMLElement | null = null;
  let pending: HTMLElement | null = null;
  let timer = 0;
  let sx = 0;
  let sy = 0;
  let downAt = 0;
  const release = (keep = 0) => {
    window.clearTimeout(timer);
    pending = null;
    const el = pressed;
    pressed = null;
    if (!el) return;
    if (keep) window.setTimeout(() => el.removeAttribute('data-pressed'), keep);
    else el.removeAttribute('data-pressed');
  };
  const press = (el: HTMLElement) => { pressed = el; el.setAttribute('data-pressed', ''); };

  document.addEventListener('pointerdown', (e) => {
    unlockAudio();
    if (e.pointerType === 'mouse') return;
    release();
    const el = (e.target as Element | null)?.closest?.(CONTROL) as HTMLElement | null;
    if (!el || (el as HTMLButtonElement).disabled) return;
    sx = e.clientX; sy = e.clientY; downAt = performance.now();
    pending = el;
    // Long enough to tell a tap from the start of a scroll, short enough to feel instant.
    timer = window.setTimeout(() => { if (pending === el) press(el); }, 90);
  }, { passive: true });
  document.addEventListener('pointermove', (e) => {
    if ((pending || pressed) && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) release();
  }, { passive: true });
  document.addEventListener('pointerup', () => {
    // A quick tap lifts before the press shows: flash it briefly so every tap still answers.
    if (pending && !pressed && performance.now() - downAt < 400) { press(pending); release(120); }
    else release(60);
  }, { passive: true });
  document.addEventListener('pointercancel', () => release(), { passive: true });

  // Scrolling: let go of any press, drop ripples, pause looping effects until it settles.
  let still = 0;
  window.addEventListener('scroll', () => {
    root.classList.toggle('scrolled', window.scrollY > 8); // the bar lifts off the page once it scrolls
    if (performance.now() < quietScrollUntil) return; // the app's own scroll (ScrollKeeper), not a finger
    release();
    document.querySelectorAll('.ripple-layer').forEach((r) => r.remove());
    if (!root.classList.contains('scrolling')) root.classList.add('scrolling');
    window.clearTimeout(still);
    still = window.setTimeout(() => root.classList.remove('scrolling'), 180);
  }, { passive: true, capture: true });

  // Where the page was before a tap: by the time the tap is heard below, a link has already changed the address. (On an iPhone the haptic tick is a click of its own.)
  let was = location.hash;
  document.addEventListener('click', (e) => { if (!hapticSwitch?.contains(e.target as Node)) was = location.hash; }, true);
  // A real tap: ripple from where the finger was, a haptic tick and a soft sound (sound.ts).
  document.addEventListener('click', (e) => {
    const t = e.target as Element | null;
    if (!t || hapticSwitch?.contains(t)) return;
    const el = t.closest?.(CONTROL) as HTMLElement | null;
    if (!el || el.closest('[data-quiet]')) return;
    ripple(el, e.clientX || sx, e.clientY || sy);
    tick();
    // Tapping the tab you're already on scrolls its page back to the top, as in native apps.
    const href = el.matches('.dock-row a') ? el.getAttribute('href') : null;
    if (href && href === was && window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'smooth' });
    // A control that made its own sound just now (a set logged, a step ticked) is not answered twice.
    if (!justPlayed()) play(el.matches('[aria-pressed], .tab, .dock-row a, .round') ? 'toggle' : 'tap');
  });
}

/**
 * What unfolds low on the screen, a fold or a row that opens (`aria-expanded`), would open under the bar: the page goes up
 * as far as it takes to see what is in it, the line that was tapped never past the upper third. And that line stays under
 * the finger when another one closes above it (the guide and the lists keep one open at a time): Chromium holds the page
 * still by itself, Safari does not.
 */
function initFolds() {
  document.addEventListener('click', (e) => {
    const line = (e.target as Element | null)?.closest?.('summary, [aria-expanded]'), fold = line?.parentElement;
    if (!line || !fold) return;
    const top = () => line.getBoundingClientRect().top, was = top();
    requestAnimationFrame(() => {
      if (!line.isConnected) return;
      const sheet = fold.closest('.modal'), box = sheet ?? document.scrollingElement!;
      const end = (sheet ?? document.querySelector('.dock'))?.getBoundingClientRect()[sheet ? 'bottom' : 'top'] ?? window.innerHeight;
      box.scrollBy({ top: top() - was, behavior: 'instant' });
      if (fold instanceof HTMLDetailsElement ? !fold.open : line.getAttribute('aria-expanded') !== 'true') return;
      const by = Math.min(fold.getBoundingClientRect().bottom - end + 16, top() - window.innerHeight / 3);
      if (by > 4) box.scrollBy({ top: by, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  }, true); // on its way down: further up, a row has already been drawn anew
}

/** Light spreading from a point, drawn in a layer of its own over the control (never inside it). */
function ripple(el: HTMLElement, x: number, y: number) {
  if (!el.isConnected) return;
  const r = el.getBoundingClientRect();
  if (!r.width) return;
  // Light needs a surface to spread on: words and rows of a list only dim.
  const own = getComputedStyle(el);
  if (own.backgroundImage === 'none' && /^(transparent|rgba\(.*, 0\))$/.test(own.backgroundColor)) return;
  if (x < r.left || x > r.right || y < r.top || y > r.bottom) { x = r.left + r.width / 2; y = r.top + r.height / 2; }
  const layer = document.createElement('span');
  layer.className = 'ripple-layer' + (el.classList.contains('primary') ? ' on-primary' : '');
  // Under the sheet this tap may be opening, over the one it is in.
  layer.style.cssText = `z-index:${el.closest('.modal, .toast') ? 70 : 45};left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${own.borderRadius}`;
  const dot = document.createElement('i');
  const size = Math.max(r.width, r.height) * 2.2;
  dot.style.cssText = `left:${x - r.left - size / 2}px;top:${y - r.top - size / 2}px;width:${size}px;height:${size}px`;
  layer.appendChild(dot);
  document.body.appendChild(layer);
  window.setTimeout(() => layer.remove(), 600);
}

/** Everything that answers a finger. A part marked data-quiet does it by itself (a button to hold). */
const CONTROL = 'button, a[href], summary, label.check, [role="button"]';
let hapticSwitch: HTMLLabelElement | null = null;
export function tick() {
  if (typeof navigator.vibrate === 'function') { navigator.vibrate(6); return; }
  if (!/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) || !('ontouchend' in document)) return;
  if (!hapticSwitch) {
    const label = document.createElement('label');
    label.setAttribute('aria-hidden', 'true');
    label.dataset.haptic = ''; // whoever listens to every click (fly.ts) leaves this one out
    label.style.cssText = 'position:fixed;left:-100px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    input.tabIndex = -1;
    label.appendChild(input);
    // Keep these synthetic clicks away from the page's own listeners.
    label.addEventListener('click', (ev) => ev.stopPropagation());
    document.body.appendChild(label);
    hapticSwitch = label;
  }
  hapticSwitch.click();
}

/** A new screen opens at its top; Back returns to where that screen was left. */
const kept = new Map<string, number>();
/** Until when scroll events come from ScrollKeeper rather than the user (initFeel ignores them). */
let quietScrollUntil = 0;
function ScrollKeeper() {
  const { pathname } = useLocation();
  const how = useNavigationType();
  const current = useRef(pathname);
  useEffect(() => {
    const save = () => kept.set(current.current, window.scrollY);
    window.addEventListener('scroll', save, { passive: true });
    return () => window.removeEventListener('scroll', save);
  }, []);
  useLayoutEffect(() => {
    if (current.current === pathname) return;
    current.current = pathname;
    const y = how === 'POP' ? kept.get(pathname) ?? 0 : 0;
    // The screen may still be loading its data: keep trying for a moment until it is tall enough.
    const until = performance.now() + 800;
    const go = () => {
      quietScrollUntil = performance.now() + 250;
      window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
      if (Math.abs(window.scrollY - y) > 2 && performance.now() < until && current.current === pathname) requestAnimationFrame(go);
    };
    go();
  }, [pathname, how]);
  return null;
}

/**
 * Christmas snowfall (owner request, December 2026: "until early January"): from December 1 to
 * January 6, soft flakes fall behind the page (.snow in ui.css), never over text or taps.
 * Outside those dates nothing is added. One movement a flake, falling and swaying in one path of
 * transforms: with two on the same element the page had to work out every frame itself. Phones set
 * to reduce motion get none.
 */
function initSnow(now = new Date()) {
  const m = now.getMonth();
  const d = now.getDate();
  if (!((m === 11 && d >= 1) || (m === 0 && d <= 6))) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const snow = document.createElement('div');
  snow.className = 'snow';
  snow.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 34; i++) {
    const f = document.createElement('i');
    const size = 2 + Math.random() * 4;
    const dur = 11 + Math.random() * 13;
    const drift = (Math.random() - 0.5) * 60, sway = 8 + Math.random() * 14, turns = 1.5 + Math.random(), turn = Math.random() * 6.3;
    f.style.cssText = [
      `left:${Math.random() * 100}%`,
      `width:${size}px`, `height:${size}px`,
      `opacity:${0.35 + Math.random() * 0.5}`,
      size > 4.5 ? 'filter:blur(0.6px)' : '',
    ].join(';');
    snow.appendChild(f);
    f.animate(Array.from({ length: 33 }, (_, k) => k / 32).map((p) => ({
      transform: `translate3d(${(drift * p + sway * Math.sin(turn + p * turns * 6.283)).toFixed(1)}px,${(p * 92).toFixed(2)}vh,0)`,
    })), { duration: dur * 1000, delay: -Math.random() * dur * 1000, iterations: Infinity });
  }
  document.body.appendChild(snow);
}

// A number that changes in place (a tile, a weight, a goal count) rolls: the old one leaves, up when
// the new one is higher and down when it is lower, and the new one follows it in. Only text changes
// count, not a new screen, so arriving on a page stays calm. A running clock is `Digits`, left alone.
const POPS = '.stat-tile .big, .weight-btn strong, .track-card .big, [data-roll]';
function initPops() {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const obs = new MutationObserver((records) => {
    if (still.matches) return;
    const seen = new Set<Element>();
    for (const r of records) {
      const holder = r.target.parentElement;
      const el = holder?.closest<HTMLElement>(POPS);
      const now = r.target.textContent ?? '', was = r.oldValue ?? '';
      if (!holder || !el || seen.has(el) || now === was || holder.closest('.digits')) continue;
      seen.add(el);
      const at = document.createRange();
      at.selectNodeContents(r.target);
      const box = at.getBoundingClientRect();
      if (!box.width || box.bottom < 0 || box.top > innerHeight) continue;
      const num = (t: string) => parseFloat(t.replace(/[^\d.]/g, ''));
      const way = num(now) < num(was) ? -1 : 1;
      const own = getComputedStyle(holder), ghost = document.createElement('span');
      ghost.className = 'num-ghost';
      ghost.setAttribute('aria-hidden', 'true');
      ghost.textContent = was;
      ghost.style.cssText = `left:${box.left + box.width / 2}px;top:${box.top}px;line-height:${box.height}px;color:${own.color};font-family:${own.fontFamily};font-size:${own.fontSize};font-weight:${own.fontWeight};font-stretch:${own.fontStretch};letter-spacing:${own.letterSpacing}`;
      document.body.appendChild(ghost);
      ghost.animate([{ transform: 'translateX(-50%)' }, { opacity: 0, transform: `translate(-50%, ${way * -0.55}em)` }], { duration: 200, easing: 'ease-in', fill: 'forwards' }).onfinish = () => ghost.remove();
      el.setAttribute('data-pop', '');
      el.animate([{ opacity: 0, transform: `translateY(${way * 0.5}em)` }, { opacity: 0, transform: `translateY(${way * 0.5}em)`, offset: 0.2 }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    }
  });
  obs.observe(document.body, { characterData: true, characterDataOldValue: true, subtree: true });
}

/**
 * Swipe from the left edge to go back, like a native iPhone app. Only in the installed app (Safari's
 * own edge swipe does this in the browser), only when there is a screen to go back to, and never
 * over a sheet or Magic's swipe page. A small cyan arrow follows the finger and fills once far enough.
 */
function initEdgeBack() {
  const installed = matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (!installed) return;
  const EDGE = 22, GO = 84;
  let x0 = 0, y0 = 0, dx = 0, state: 0 | 1 | 2 = 0, finger = 0;
  let cue: HTMLDivElement | null = null;
  const mine = (l: TouchList) => Array.from(l).find((t) => t.identifier === finger);
  const drop = (went: boolean) => {
    const c = cue; cue = null;
    if (!c) return;
    c.classList.add(went ? 'went' : 'gone');
    window.setTimeout(() => c.remove(), 260);
  };
  document.addEventListener('touchstart', (e) => {
    if (state === 2) { if (e.touches.length > 1) return; drop(false); } // another finger changes nothing; a swipe whose end was never told is over
    state = 0;
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    if (t.clientX > EDGE) return;
    if (!((history.state as { idx?: number } | null)?.idx)) return;
    if (document.querySelector('.backdrop, .swipe-page')) return;
    x0 = t.clientX; y0 = t.clientY; dx = 0; state = 1; finger = t.identifier;
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    const t = mine(e.touches);
    if (!state || !t) return;
    dx = t.clientX - x0;
    const dy = t.clientY - y0;
    if (state === 1) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > dx) { state = 0; return; }
      if (dx < 12) return;
      state = 2;
      cue = document.createElement('div');
      cue.className = 'edge-back';
      cue.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cue);
    }
    e.preventDefault();
    if (cue) {
      const pull = Math.min(dx, 140);
      cue.style.top = `${t.clientY}px`;
      cue.style.setProperty('--pull', String(Math.min(1, pull / GO)));
      cue.style.transform = `translate(${Math.min(pull, GO) * 0.75 - 44}px, -50%)`;
      const ready = dx >= GO;
      if (ready !== cue.hasAttribute('data-ready')) { cue.toggleAttribute('data-ready', ready); if (ready) tick(); }
    }
  }, { passive: false });
  const end = (e: TouchEvent) => {
    if (!mine(e.changedTouches)) return; // another finger was lifted
    if (state === 2) {
      const go = dx >= GO;
      drop(go);
      if (go) history.back();
    }
    state = 0;
  };
  document.addEventListener('touchend', end);
  document.addEventListener('touchcancel', () => { state = 0; drop(false); });
}
