/**
 * Line icons (premium refresh, December 2026: "simple yet visually appealing icons").
 * One family: 24 px grid, 1.75 px round strokes, currentColor. Shared by every app's tabs;
 * TAB_ICONS picks one by tab label, so apps need no change to get theirs.
 */
import type { ReactElement } from 'react';

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const ICONS: Record<string, ReactElement> = {
  data: <><path d="M7.5 18.5a4 4 0 0 1-.6-7.95 5.3 5.3 0 0 1 10.3-1.1 4.6 4.6 0 0 1-.4 9.05z" /><path d="M12 16.5v-5M9.8 13.4L12 11.2l2.2 2.2" /></>,
  help: <><path d="M9 9.2a3 3 0 1 1 4.6 2.5c-1 .7-1.6 1.2-1.6 2.5" /><path d="M12 17.8h.01" strokeWidth={2.6} /></>,
  dumbbell: <><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11" /></>,
  apple: <><path d="M12 7.5c-1.6-1.2-4.5-1.4-6 .6-1.9 2.5-1 7.4 1.6 10.4 1.3 1.5 2.7 1.6 4.4.8 1.7.8 3.1.7 4.4-.8 2.6-3 3.5-7.9 1.6-10.4-1.5-2-4.4-1.8-6-.6z" /><path d="M12 7.5c0-2 .8-3.4 2.5-4" /></>,
  sunrise: <><path d="M4 18h16M7 18a5 5 0 0 1 10 0" /><path d="M12 4.5v3M5.2 9.2l1.9 1.9M18.8 9.2l-1.9 1.9" /></>,
  chart: <><path d="M4 19.5h16" /><path d="M5 15l4.5-4.5 3.5 3L19 7.5" /><path d="M15 7.5h4v4" /></>,
  library: <><rect x="4" y="4" width="16" height="16" rx="3.5" /><path d="M9 9.5v5M6.5 12h5" /><circle cx="15.5" cy="10.5" r="0.6" fill="currentColor" /><circle cx="16.5" cy="13.5" r="0.6" fill="currentColor" /></>,
  calendar: <><rect x="4" y="5.5" width="16" height="14.5" rx="3" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /><path d="M8.5 14h.01M12 14h.01M15.5 14h.01" strokeWidth={2.6} /></>,
  news: <><path d="M5 5.5h11v13.5H6.5A1.5 1.5 0 0 1 5 17.5z" /><path d="M16 9h3v8.5a1.5 1.5 0 0 1-3 0" /><path d="M8 9h5M8 12h5M8 15h3" /></>,
  setup: <><rect x="3.5" y="5" width="17" height="11" rx="2.5" /><path d="M9 20h6M12 16v4" /></>,
  shield: <><path d="M12 3.5l7 2.6v5.4c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6.1z" /><path d="M9 12l2.2 2.2L15.5 10" /></>,
  bars: <><path d="M6 19.5v-6M12 19.5v-14M18 19.5v-9" /></>,
  ticket: <><path d="M4 8a2 2 0 0 0 2-2h12a2 2 0 0 0 2 2v8a2 2 0 0 0-2 2H6a2 2 0 0 0-2-2z" /><path d="M10 6v12" strokeDasharray="1.6 2.4" /></>,
  cards: <><rect x="8" y="3.5" width="11" height="15" rx="2" /><path d="M5.8 6.3l-.9.3a1.6 1.6 0 0 0-1 2l3.6 10.7a1.6 1.6 0 0 0 2 1l3.7-1.3" /></>,
  kept: <><rect x="6" y="3.5" width="12" height="17" rx="2.4" /><path d="M9.1 12.3l2.1 2.1 3.8-4.4" /></>,
  anvil: <><path d="M8 12.5h12.5v1.8c-2.6.1-4.3 1.2-4.6 3.2h.6A1.5 1.5 0 0 1 18 19v2H8.5v-2A1.5 1.5 0 0 1 10 17.5h.7c-.2-1.3-1-2-2.7-2.2-2.8-.3-4.9-1.2-5.7-2.8z" /><path d="M9.7 2.8l3.7 1.6-2 4.7-3.7-1.6z" fill="currentColor" /><path d="M12.7 6.5l7.5 3.2" /><g className="hot"><path d="M5.4 9.3L3.7 8.6M5.9 6.3L5 5" /></g></>,
  chest: <><path d="M2.5 13.6l10 2.4v5.4l-8.5-2a2 2 0 0 1-1.5-2z" /><path d="M12.5 16l7.3-3.3v4a2 2 0 0 1-1.2 1.8l-6.1 2.9" /><path d="M8.5 9.3L9 3.8a1.5 1.5 0 0 1 1.8-1.3l9.2 2.1c2 .5 2.4 2.4 1.9 4.6-.4 1.7-1.1 2.9-2.1 3.5l.5-6" /><g className="riches" fill="currentColor" stroke="none"><path d="M3.7 12.8c0-1.6 1.3-2.7 2.8-2.4.5-1.5 1.9-2.3 3.3-1.9 1.5-.2 2.6.4 3.1 1.7 1.5-.2 2.7.4 3.1 1.6l1.7.5-5.3 2.4-3.4-.8a1.6 1.6 0 1 1-3.1-.7z" /><circle cx="7.9" cy="16.3" r="1.35" /></g><g className="jewel" fill="currentColor" stroke="none"><path d="M14.8 6.3l1.9 1.6-1.9 2.5-1.9-2.5z" /></g></>,
  search: <><circle cx="10.6" cy="10.6" r="6.1" /><path d="M15.2 15.2l5 5" /></>,
  swords: <><g transform="translate(0 1.2)"><g transform="rotate(45 12 12)"><path d="M10.6 9.6v-7L12 0l1.4 2.6v7zM10.6 14.2h2.8V16h-2.8z" fill="currentColor" stroke="none" /><path d="M9.1 16h5.8M12 16.4v3.8" /><circle cx="12" cy="21.6" r="1.25" fill="currentColor" stroke="none" /></g><g transform="rotate(-45 12 12)"><path d="M10.6 15.8V2.6L12 0l1.4 2.6v13.2z" fill="currentColor" stroke="none" /><path d="M9.1 16h5.8M12 16.4v3.8" /><circle cx="12" cy="21.6" r="1.25" fill="currentColor" stroke="none" /></g></g><g className="hot"><path d="M12 6.8V3.6M9.6 6l-.8-1.8M14.4 6l.8-1.8" /></g></>,
  brazier: <><path d="M3.8 14h16.4c-.5 2.7-2.6 4.3-5.4 4.3H9.2c-2.8 0-4.9-1.6-5.4-4.3zM12 18.5v2.7M8.2 21.4h7.6" /><g className="hot" fill="currentColor" stroke="none"><path d="M8.3 12.6c-1.5-3.6 1.7-4.6 2.4-8 2.9 1.5 3 3.3 2.9 4.8.8-.4 1.3-1.1 1.4-2 1.5 1.6 1.8 3.5 1 5.2z" /><circle cx="6" cy="7.4" r="1" /><circle cx="18" cy="5.2" r="1.1" /><circle cx="14.3" cy="2.3" r=".9" /></g></>,
  shuffle: <><path d="M4 7h3.5c4 0 5 10 9 10H20M4 17h3.5c1.5 0 2.5-1.4 3.3-3.2M13.2 10.2C14 8.4 15 7 16.5 7H20" /><path d="M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5" /></>,
};

/** Which icon each tab label gets (every app's tabs). */
const TAB_ICONS: Record<string, string> = {
  Train: 'dumbbell', Food: 'apple', Routine: 'sunrise', Progress: 'chart',
  Library: 'library', Calendar: 'calendar', News: 'news', Setup: 'setup',
  Teams: 'shield', Stats: 'bars', Bets: 'ticket',
  'Locker Room': 'jersey', Scoreboard: 'scoreboard', 'Press Box': 'mic', Tickets: 'stub',
  Projects: 'cards', Shuffle: 'shuffle', Kept: 'kept',
  Forge: 'anvil', Collection: 'chest', Search: 'search', 'Proving Ground': 'swords', Sparks: 'brazier',
};

export function Icon({ name, size = 20, className }: { name: string; size?: number; className?: string }) {
  const body = ICONS[name];
  if (!body) return null;
  return <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden {...P}>{body}</svg>;
}

export function TabIcon({ label }: { label: string }) {
  const name = TAB_ICONS[label];
  return name ? <Icon name={name} size={19} className="tab-ico" /> : null;
}
