/**
 * Keeps every project's pool up to date with newly revealed cards.
 *
 * There is no server, so nothing can run while the app is closed. Instead, each
 * time the app is opened or brought back to the front, every project that has
 * not been checked in the last 12 hours re-asks Scryfall for cards that match
 * its search and are not in its pool yet (see `api.scanNewCards`). Scryfall
 * lists preview cards as soon as they are officially revealed, so this follows
 * a preview season without having to watch for set announcements.
 *
 * Unbans: the Commander ban list is checked too (news.ts). When it differs from the
 * list a project last saw, that project's whole search runs again at once, so cards
 * that just became legal join its pool, marked as unbanned.
 */
import { api } from './api';
import { banKey, banList } from './news';
import { fillCards, purgeNonCardsEverywhere } from './store';

const EVERY_MS = 12 * 3600_000;
let running = false;

export async function checkAllProjects() {
  if (running || !navigator.onLine) return;
  running = true;
  try {
    // A changed Commander ban list (an unban, say) is checked right away, not 12 hours later.
    const bans = await banList().catch(() => null);
    const key = bans ? banKey(bans.names) : null;
    for (const p of await api.projects()) {
      if (p.status !== 'ready') continue;
      const banChanged = key != null && p.bansKey !== key;
      if (!banChanged && p.scannedAt && Date.now() - new Date(p.scannedAt).getTime() < EVERY_MS) continue;
      try {
        await api.scanNewCards(p.id);
      } catch {
        // Offline or Scryfall unavailable: the next opening tries again.
      }
    }
  } finally {
    running = false;
  }
}

export function initNewCards() {
  // One-time repair: an earlier version let tokens of unreleased sets into pools.
  const FLAG = 'stm.purgedNonCards';
  let done = false;
  try { done = localStorage.getItem(FLAG) === '1'; } catch { /* ignore */ }
  const repair = done
    ? Promise.resolve()
    : purgeNonCardsEverywhere().then(() => { try { localStorage.setItem(FLAG, '1'); } catch { /* ignore */ } }).catch(() => {});
  // Cards a restore could not fetch come first, then the new ones.
  const look = () => void fillCards().catch(() => {}).then(checkAllProjects);
  void repair.then(() => window.setTimeout(look, 4000));
  window.addEventListener('online', look);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') look(); });
}

/** Screens call this to reload when a check has changed a project. Returns the unsubscribe function. */
export function onProjectsChanged(fn: () => void) {
  window.addEventListener('stm:projects', fn);
  return () => window.removeEventListener('stm:projects', fn);
}
