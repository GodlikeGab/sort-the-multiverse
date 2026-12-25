import { StrictMode, useEffect, useLayoutEffect, useRef, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, useLocation, useNavigationType } from 'react-router-dom';
import { initAutosave } from './autosave';
import { initDecor } from './decor';
import { initFly } from './fly';
import { initGlide } from './glide';
import { initStale, loadRest } from './later';
import { launch } from './launch';
import { initPull } from './pull';
import { play, unlockAudio } from './sound';
import { initViewport } from './viewport';
import './styles.css';
import './polish.css';
import './premium.css';
import './finish.css';
import './stage.css';

/** Starts an app: offline shell, screen-size fixes, automatic backups, the app's own start-up work, then the page. */
export function boot(app: ReactElement, inits: (() => void)[] = []) {
  // Offline app shell: lets the installed app open instantly, even without a connection.
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }
  initStale();
  initViewport();
  launch();
  initFeel();
  initSnow();
  initEdgeBack();
  initPops();
  initDecor();
  initGlide();
  initFly();
  initPull();
  initAutosave();
  for (const f of inits) f();
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <HashRouter>
        <ScrollKeeper />
        {app}
      </HashRouter>
    </StrictMode>,
  );
  loadRest();
}

/**
 * Premium layer (December 2026): how presses feel on a touch screen. The browser's own :active
 * state fires the instant a finger lands, also when that finger is starting a scroll, so cards
 * shrank and rippled under a scrolling thumb (owner: "janky with touch"). On touch, a press is now
 * shown only once the finger has rested on a control for a moment without moving (data-pressed,
 * styled in premium.css), and let go the instant the page scrolls; the ripple plays when a tap
 * actually happens (finger lifted, no scroll) and is removed if the page moves. A mouse keeps the
 * browser's :active. Looping light effects pause while the page scrolls (html.scrolling).
 */
function initFeel() {
  const root = document.documentElement;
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
    const el = (e.target as Element | null)?.closest?.(TOUCHABLE) as HTMLElement | null;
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

  // A real tap: ripple from where the finger was, a haptic tick and a soft sound (sound.ts).
  document.addEventListener('click', (e) => {
    const t = e.target as Element | null;
    if (!t || hapticSwitch?.contains(t)) return;
    const el = t.closest?.(PRESSABLE) as HTMLElement | null;
    if (!el) return;
    ripple(el, e.clientX || sx, e.clientY || sy);
    tick();
    // Tapping the tab you're already on scrolls its page back to the top, as in native apps.
    const href = el.matches('.dock-row a') ? el.getAttribute('href') : null;
    if (href && href === location.hash && window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'smooth' });
    play(el.matches('.chip, .seg button, .tab, .load-tabs button, .dock-row a, .round') ? 'toggle' : 'tap');
  });
}

/** Light spreading from a point, drawn in a layer of its own over the control (never inside it). */
function ripple(el: HTMLElement, x: number, y: number) {
  if (!el.isConnected) return;
  const r = el.getBoundingClientRect();
  if (!r.width) return;
  if (x < r.left || x > r.right || y < r.top || y > r.bottom) { x = r.left + r.width / 2; y = r.top + r.height / 2; }
  const layer = document.createElement('span');
  layer.className = 'ripple-layer' + (el.classList.contains('primary') ? ' on-primary' : '');
  // Under the sheet this tap may be opening, over the one it is in.
  layer.style.cssText = `z-index:${el.closest('.modal, .toast') ? 70 : 45};left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(el).borderRadius}`;
  const dot = document.createElement('i');
  const size = Math.max(r.width, r.height) * 2.2;
  dot.style.cssText = `left:${x - r.left - size / 2}px;top:${y - r.top - size / 2}px;width:${size}px;height:${size}px`;
  layer.appendChild(dot);
  document.body.appendChild(layer);
  window.setTimeout(() => layer.remove(), 520);
}

/** Everything that gives way under a finger (a wider set than what ripples and ticks). */
const TOUCHABLE = '.seat-map button, .who-won > button, .dice, .wall-card, .card-note, .seat-chip, .news-set-row, .swap-grid > button, .remind-head, .remind-days button, .weight-card, .year-wall > button, .wall-lead, .soon-hero, button.cal-row, .price-card, .queue-strip button, .free-card, .round-act, .num-notes > *, .num-covers button, .hour-bars button, .fresh-row, .map-play, .trophy-wall > button, .trophy-next, .goal-wall > button, .shot, .your-player, .podium > button, .leader-row, .gc-leaders button, .binder-slot, .duel-card, .recent-row, .air-row, .quick-tile, .quick-hit, .story-card-btn, .rest-mid, .warm-up li button, .cook-timer, .score-tile, .game-tap, .type-ring, .find-row, .done-lifts > button, .phase-list > button, .news-games > button, .setup-plus, .story-card, .lead-story, .round-step, .under-pick > *, .fold > summary, .plan-row, .found, .rail-card, .month-chip, .sc-cell.has, .print-cell, .pick-tile, .btn, .run-btn, .chip, .seg button, .dock-row a, .round, .tab, .routine-item, .phase-chip, .plate-btn, .load-tabs button, a.panel, button.panel, .team-card, .project, .cal-cell, .game-row, .news-item, .round-row, .meal-like, .print-tile, .art-tile, .type-chip, .undo-bar, .info-btn, .link-btn, .stack-plate, .bar-plate, .log-row, .lift-row, .grocery-item, .weight-btn, .poster';
const PRESSABLE = '.seat-map button, .who-won > button, .dice, .wall-card, .card-note, .seat-chip, .news-set-row, .swap-grid > button, .remind-head, .remind-days button, .weight-card, .soon-hero, button.cal-row, .price-card, .queue-strip button, .free-card, .round-act, .num-notes > *, .num-covers button, .hour-bars button, .year-bars button, .fresh-row, .map-play, .trophy-wall > button, .trophy-next, .goal-wall > button, .shot, .your-player, .podium > button, .leader-row, .gc-leaders button, .binder-slot, .duel-card, .recent-row, .air-row, .quick-tile, .quick-hit, .story-card-btn, .done-lifts > button, .phase-list > button, .news-games > button, .setup-plus, .story-card, .lead-story, .round-step, .under-pick > *, .fold > summary, .plan-go, .found, .rail-card, .month-chip, .sc-cell.has, .print-cell, .pick-tile, .wall-lead, .set-hero, .meal-slot.full, .plan-item-head, .btn, .chip, .seg button, .dock-row a, .round, .tab, .routine-item, .phase-chip, .plate-btn, .load-tabs button, a.panel, .team-card, .project, .link-btn, .home-row, .track-row, .news-item, .weight-btn, .poster, .shelf-item.on, .log-row, .lift-row, .grocery-item';
let hapticSwitch: HTMLLabelElement | null = null;
export function tick() {
  if (typeof navigator.vibrate === 'function') { navigator.vibrate(6); return; }
  if (!/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) || !('ontouchend' in document)) return;
  if (!hapticSwitch) {
    const label = document.createElement('label');
    label.setAttribute('aria-hidden', 'true');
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
 * January 6, soft flakes fall behind the page (premium.css .snow), never over text or taps.
 * Outside those dates nothing is added. Transforms and opacity only, so the phone's compositor
 * does the work; phones set to reduce motion get none.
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
    f.style.cssText = [
      `left:${Math.random() * 100}%`,
      `width:${size}px`, `height:${size}px`,
      `opacity:${0.35 + Math.random() * 0.5}`,
      `--dx:${(Math.random() - 0.5) * 60}px`,
      `--sway:${8 + Math.random() * 14}px`,
      `animation-duration:${dur}s, ${3 + Math.random() * 3}s`,
      `animation-delay:${-Math.random() * dur}s, ${-Math.random() * 4}s`,
      size > 4.5 ? 'filter:blur(0.6px)' : '',
    ].join(';');
    snow.appendChild(f);
  }
  document.body.appendChild(snow);
}

// A number that changes in place (a tile, a weight, a goal count) gives a small pop. Only text
// changes count, not a new screen, so arriving on a page stays calm.
const POPS = '.stat-tile .big, .big-tile .big, .weight-btn strong, .goal-line strong, .track-card .big';
function initPops() {
  const obs = new MutationObserver((records) => {
    const seen = new Set<Element>();
    for (const r of records) {
      const el = r.target.parentElement?.closest(POPS);
      if (!el || seen.has(el)) continue;
      seen.add(el);
      el.removeAttribute('data-pop');
      void (el as HTMLElement).offsetWidth;
      el.setAttribute('data-pop', '');
    }
  });
  obs.observe(document.body, { characterData: true, subtree: true });
}

/**
 * Swipe from the left edge to go back, like a native iPhone app. Only in the installed app (Safari's
 * own edge swipe does this in the browser), only when there is a screen to go back to, and never
 * over a sheet or Magic's full-screen pages. A small cyan arrow follows the finger and fills once far enough.
 */
function initEdgeBack() {
  const installed = matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (!installed) return;
  const EDGE = 22, GO = 84;
  let x0 = 0, y0 = 0, dx = 0, state: 0 | 1 | 2 = 0;
  let cue: HTMLDivElement | null = null;
  const drop = (went: boolean) => {
    const c = cue; cue = null;
    if (!c) return;
    c.classList.add(went ? 'went' : 'gone');
    window.setTimeout(() => c.remove(), 260);
  };
  document.addEventListener('touchstart', (e) => {
    state = 0;
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    if (t.clientX > EDGE) return;
    if (!((history.state as { idx?: number } | null)?.idx)) return;
    if (document.querySelector('.backdrop, .swipe-page, .full-page')) return;
    x0 = t.clientX; y0 = t.clientY; dx = 0; state = 1;
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!state) return;
    const t = e.touches[0];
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
  const end = () => {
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
