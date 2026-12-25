/**
 * Calendar files (December 2026). An installed web app cannot remind you of anything while it is
 * closed, but the phone's own calendar can: this hands it an event with an alert, through the
 * share sheet where files can be shared, else as a download. Nothing is sent anywhere else.
 */
import { shareFile } from './share';

export interface CalendarItem {
  /** Stays the same for the same event, so adding it again updates it where the calendar allows. */
  uid: string;
  title: string;
  /** "2027-02-05" for a whole day, or a full timestamp for a start time. */
  at: string;
  minutes?: number;
  note?: string;
  url?: string;
  /** Alert this long before a timed event (minutes); whole days alert at 9 in the morning. */
  alert?: number;
  /** Weekdays it comes back on, every week (0 = Sunday). Its time is then the phone's own, summer and winter. */
  repeat?: number[];
}

const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
/** The next time one of these weekdays reaches this hour ("17:30"), as a local timestamp for `at`. */
export function nextOn(days: number[], time: string, now = new Date()): string {
  const [h, m] = time.split(':').map(Number);
  for (let i = 0; i < 8; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, h, m);
    if (d > now && days.includes(d.getDay())) return `${day(d).replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3')}T${time}:00`;
  }
  return now.toISOString();
}

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
const utc = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const local = (d: Date) => `${day(d)}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`;
const day = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
/** Lines are at most 75 bytes; a longer one continues on the next after a space. */
function fold(line: string) {
  const out: string[] = [];
  let cur = '', size = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (size + n > 73) { out.push(cur); cur = ' '; size = 1; }
    cur += ch; size += n;
  }
  return [...out, cur].join('\r\n');
}

export function icsText(items: CalendarItem[], now = new Date()): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Personal apps//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const x of items) {
    const whole = x.at.length === 10;
    const start = new Date(whole ? `${x.at}T12:00:00` : x.at);
    lines.push('BEGIN:VEVENT', `UID:${x.uid}@personal-apps`, `DTSTAMP:${utc(now)}`);
    if (whole) {
      const next = new Date(start); next.setDate(next.getDate() + 1);
      lines.push(`DTSTART;VALUE=DATE:${day(start)}`, `DTEND;VALUE=DATE:${day(next)}`, 'TRANSP:TRANSPARENT');
    } else {
      const end = new Date(start.getTime() + (x.minutes ?? 60) * 60_000);
      const at = x.repeat ? local : utc;
      lines.push(`DTSTART:${at(start)}`, `DTEND:${at(end)}`);
      if (x.repeat) lines.push(`RRULE:FREQ=WEEKLY;BYDAY=${[...x.repeat].sort().map((d) => DAYS[d]).join(',')}`);
    }
    lines.push(`SUMMARY:${esc(x.title)}`);
    if (x.note) lines.push(`DESCRIPTION:${esc(x.note)}`);
    if (x.url) lines.push(`URL:${x.url}`);
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(x.title)}`, `TRIGGER:${whole ? 'PT9H' : `-PT${x.alert ?? 30}M`}`, 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

export const addToCalendar = (items: CalendarItem[], name: string) =>
  shareFile(new File([icsText(items)], `${name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase() || 'event'}.ics`, { type: 'text/calendar' }));
