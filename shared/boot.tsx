import { StrictMode, useEffect, useLayoutEffect, useRef, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, useLocation, useNavigationType } from 'react-router-dom';
import { initAutosave } from './autosave';
import { play, unlockAudio } from './sound';
import { initViewport } from './viewport';
import './styles.css';
import './polish.css';
import './premium.css';

/** Starts an app: offline shell, screen-size fixes, automatic backups, the app's own start-up work, then the page. */
export function boot(app: ReactElement, inits: (() => void)[] = []) {
  // Offline app shell: lets the installed app open instantly, even without a connection.
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }
  initViewport();
  initFeel();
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
}

/**
 * Premium layer (December 2026). iOS Safari shows :active (pressed) styles only when the page
 * listens for touches, so every press gives way under the finger.
 */
function initFeel() {
  document.addEventListener('touchstart', () => {}, { passive: true });
  // Ripple: light spreads from where the finger landed. Drawn in a layer of its own over the
  // pressed control (same box and corners), so the page's own elements are never touched.
  document.addEventListener('pointerdown', (e) => {
    const el = (e.target as Element | null)?.closest?.(PRESSABLE) as HTMLElement | null;
    if (!el || (el as HTMLButtonElement).disabled) return;
    const r = el.getBoundingClientRect();
    const layer = document.createElement('span');
    layer.className = 'ripple-layer' + (el.classList.contains('primary') ? ' on-primary' : '');
    layer.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(el).borderRadius}`;
    const dot = document.createElement('i');
    const size = Math.max(r.width, r.height) * 2.4;
    dot.style.cssText = `left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px;width:${size}px;height:${size}px`;
    layer.appendChild(dot);
    document.body.appendChild(layer);
    window.setTimeout(() => layer.remove(), 700);
  }, { passive: true });
  // A light haptic tick on presses: vibrate where the browser allows it (Android); on an iPhone
  // (iOS 18 and later), toggling a hidden switch gives the system's own tick. Elsewhere nothing.
  // With a soft sound (sound.ts): a rising pair for things that switch on or off, a tick otherwise.
  document.addEventListener('pointerdown', unlockAudio, { passive: true });
  document.addEventListener('click', (e) => {
    const t = e.target as Element | null;
    if (!t || hapticSwitch?.contains(t)) return;
    const el = t.closest?.(PRESSABLE);
    if (!el) return;
    tick();
    play(el.matches('.chip, .seg button, .tab, .load-tabs button, .section-bar a') ? 'toggle' : 'tap');
  });
}

const PRESSABLE = '.btn, .chip, .seg button, .section-bar a, .tab, .routine-item, .phase-chip, .plate-btn, .coming-row, .load-tabs button, a.panel, .team-card, .project';
let hapticSwitch: HTMLLabelElement | null = null;
function tick() {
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
      window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
      if (Math.abs(window.scrollY - y) > 2 && performance.now() < until && current.current === pathname) requestAnimationFrame(go);
    };
    go();
  }, [pathname, how]);
  return null;
}
