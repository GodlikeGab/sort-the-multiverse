/**
 * Calendar files (December 2026). An installed web app cannot remind you of anything while it is
 * closed, but the phone's own calendar can: this hands it an event with an alert, through the
 * share sheet where files can be shared, else as a download. Nothing is sent anywhere else.
 */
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
}

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
const utc = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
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
    } else lines.push(`DTSTART:${utc(start)}`, `DTEND:${utc(new Date(start.getTime() + (x.minutes ?? 60) * 60_000))}`);
    lines.push(`SUMMARY:${esc(x.title)}`);
    if (x.note) lines.push(`DESCRIPTION:${esc(x.note)}`);
    if (x.url) lines.push(`URL:${x.url}`);
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(x.title)}`, `TRIGGER:${whole ? 'PT9H' : `-PT${x.alert ?? 30}M`}`, 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

/** Hands a file to the phone's share sheet, or downloads it. False when the person closed the sheet. */
export async function shareFile(file: File): Promise<boolean> {
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; } catch (e) { if ((e as Error).name === 'AbortError') return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return true;
}
export const addToCalendar = (items: CalendarItem[], name: string) =>
  shareFile(new File([icsText(items)], `${name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase() || 'event'}.ics`, { type: 'text/calendar' }));
