import { localDay } from '../../shared/day';

/** Goal days in a row: up to today, or up to yesterday while today is still open. */
export interface Streak { n: number; best: number; /** Today's goal is met. */ today: boolean; days: string[] }

const next = (day: string, by = 1) => { const d = new Date(`${day}T12:00:00`); d.setDate(d.getDate() + by); return localDay(d); };

export function streakOf(met: Iterable<string>, today = localDay()): Streak {
  const days = [...new Set(met)].filter((d) => d <= today).sort(), has = new Set(days);
  let best = 0, run = 0, last = '';
  for (const d of days) { run = last && next(last) === d ? run + 1 : 1; best = Math.max(best, run); last = d; }
  return { n: last === today || last === next(today, -1) ? run : 0, best, today: has.has(today), days };
}
