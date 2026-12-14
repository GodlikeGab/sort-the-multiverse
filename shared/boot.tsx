import { StrictMode, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { initAutosave } from './autosave';
import { initViewport } from './viewport';
import './styles.css';
import './polish.css';

/** Starts an app: offline shell, screen-size fixes, automatic backups, the app's own start-up work, then the page. */
export function boot(app: ReactElement, inits: (() => void)[] = []) {
  // Offline app shell: lets the installed app open instantly, even without a connection.
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }
  initViewport();
  initAutosave();
  for (const f of inits) f();
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <HashRouter>{app}</HashRouter>
    </StrictMode>,
  );
}
