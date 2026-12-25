/**
 * Line icons (premium refresh, December 2026: "simple yet visually appealing icons").
 * One family: 24 px grid, 1.75 px round strokes, currentColor. Shared by every app's tabs;
 * TAB_ICONS picks one by tab label, so apps need no change to get theirs.
 */
import type { ReactElement } from 'react';

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const ICONS: Record<string, ReactElement> = {
  data: <><path d="M7.5 18.5a4 4 0 0 1-.6-7.95 5.3 5.3 0 0 1 10.3-1.1 4.6 4.6 0 0 1-.4 9.05z" /><path d="M12 16.5v-5M9.8 13.4L12 11.2l2.2 2.2" /></>,
  plus: <><path d="M12 5.5v13M5.5 12h13" /></>,
  help: <><path d="M9 9.2a3 3 0 1 1 4.6 2.5c-1 .7-1.6 1.2-1.6 2.5" /><path d="M12 17.8h.01" strokeWidth={2.6} /></>,
  dumbbell: <><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11" /></>,
  shoe: <><path d="M3.5 16.5c0-3.2.9-7.2 2-9.5l3.2 1.1c.2 1.9 1.9 3 4 3 3 0 6.3 2 7.3 5.4z" /><path d="M3.5 19h17" /></>,
  play: <><path d="M4 9.5l3 7.5h10l3-7.5-4.6 3.1L12 5.500 8.600 12.600z" /><path d="M7 20h10" /></>,
  apple: <><path d="M12 7.5c-1.6-1.2-4.5-1.4-6 .6-1.9 2.5-1 7.4 1.6 10.4 1.3 1.5 2.7 1.6 4.4.8 1.7.8 3.1.7 4.4-.8 2.6-3 3.5-7.9 1.6-10.4-1.5-2-4.4-1.8-6-.6z" /><path d="M12 7.5c0-2 .8-3.4 2.5-4" /></>,
  bowl: <><path d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0z" /><path d="M9 8c0-1.4 1-1.6 1-3M13 8c0-1.4 1-1.6 1-3" /></>,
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
  shuffle: <><path d="M4 7h3.5c4 0 5 10 9 10H20M4 17h3.5c1.5 0 2.5-1.4 3.3-3.2M13.2 10.2C14 8.4 15 7 16.5 7H20" /><path d="M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5" /></>,
};

/** Which icon each tab label gets (every app's tabs). */
const TAB_ICONS: Record<string, string> = {
  Train: 'dumbbell', Run: 'shoe', Food: 'apple', Meals: 'bowl', Routine: 'sunrise', Progress: 'chart',
  Library: 'library', Calendar: 'calendar', News: 'news', Setup: 'setup',
  Teams: 'shield', Stats: 'bars', Bets: 'ticket',
  Projects: 'cards', Shuffle: 'shuffle', Play: 'play',
  Data: 'data', New: 'plus',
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
