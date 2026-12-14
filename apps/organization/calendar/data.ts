/**
 * Calendar events, said out loud (or typed) and kept on the device in the hub's
 * `items` store, collection `calevents`, so the automatic backup covers them.
 * No reminders: an installed web app on an iPhone cannot show a notification at
 * a set time without a server (owner decision, December 2026: drop reminders).
 */
export interface CalEvent {
  id: string;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM, or null for all day. */
  start: string | null;
  end: string | null;
  /** Last day of an event over several days. */
  endDate: string | null;
  note?: string;
  /** The sentence it came from, as heard. */
  said?: string;
  createdAt: string;
  updatedAt: string;
}

export const CAL = 'calevents';
const pad = (n: number) => String(n).padStart(2, '0');
export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayIso = () => isoDay(new Date());

/** Last day the event covers. */
export const lastDay = (e: CalEvent) => (e.endDate && e.endDate > e.date ? e.endDate : e.date);

/** Events in time order: by day, all-day ones first, then by start time. */
export const byTime = (a: CalEvent, b: CalEvent) =>
  a.date.localeCompare(b.date) || (a.start ?? '').localeCompare(b.start ?? '') || a.createdAt.localeCompare(b.createdAt);

/** "10 AM", "7:30 PM" in the phone's own style. */
export function fmtTime(t: string): string {
  const [h, m] = t.split(':').map(Number);
  return new Date(2026, 0, 1, h, m).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/** "10 AM – 12 PM", "All day", "Until Sat 11 Jan". */
export function fmtWhen(e: CalEvent): string {
  if (e.endDate && e.endDate > e.date) return `${e.start ? `${fmtTime(e.start)} · ` : ''}until ${fmtDay(e.endDate)}`;
  if (!e.start) return 'All day';
  return e.end ? `${fmtTime(e.start)} – ${fmtTime(e.end)}` : fmtTime(e.start);
}

/** "Today", "Tomorrow", or "Thu 10 Dec" (with the year when it is not this year). */
export function fmtDay(d: string, long = false): string {
  const day = new Date(`${d}T12:00:00`);
  const now = new Date(); now.setHours(12, 0, 0, 0);
  const diff = Math.round((day.getTime() - now.getTime()) / 86400_000);
  const base = day.toLocaleDateString(undefined, {
    weekday: long ? 'long' : 'short', day: 'numeric', month: long ? 'long' : 'short',
    year: day.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  });
  if (diff === 0) return long ? `Today · ${base}` : 'Today';
  if (diff === 1) return long ? `Tomorrow · ${base}` : 'Tomorrow';
  if (diff === -1) return long ? `Yesterday · ${base}` : 'Yesterday';
  return base;
}

/** The next events from now on (ongoing ones included). */
export function upcoming(events: CalEvent[], from = todayIso()): CalEvent[] {
  return events.filter((e) => lastDay(e) >= from).sort(byTime);
}
