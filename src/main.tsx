import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import { initAutosave } from './autosave';
import { initGames } from './games/data';
import { migrateKg } from './health/data';
import { initMagicNews } from './magic/news';
import { initNewCards } from './newcards';
import { initSports } from './sports/data';
import { initViewport } from './viewport';
import './styles.css';
import './polish.css';

// Offline app shell: lets the installed app open instantly, even without a connection.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

initViewport();
initAutosave();
initNewCards();
initGames();
initSports();
initMagicNews();
void migrateKg();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
);
