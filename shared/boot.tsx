import { StrictMode, useEffect, useLayoutEffect, useRef, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, useLocation, useNavigationType } from 'react-router-dom';
import { initAutosave } from './autosave';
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
