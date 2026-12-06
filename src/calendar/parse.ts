import * as chrono from 'chrono-node';
import type { ParsedComponents } from 'chrono-node';
import { isoDay } from './data';

/**
 * Turns what was said ("I have a haircut next Thursday at 10 a.m.") into events.
 * Dates and times are read by chrono-node (on the device, no server); the title is
 * what is left of the sentence once the date words and filler are taken out.
 * Several events can be said at once, as separate sentences or joined by "and"
 * ("dentist Thursday at 3 and dinner with Marie Saturday at 7").
 */
export interface Draft {
  title: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM, or null for an all-day event. */
  start: string | null;
  end: string | null;
  /** Last day, when the event runs over several days. */
  endDate: string | null;
}

const pad = (n: number) => String(n).padStart(2, '0');
const hm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTH_WORD = /^(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*$/i;

/**
 * "10 a.m." → "10 am", so the dots don't end a sentence; "o'clock" is dropped;
 * "the 15th" with no month → the next 15th, with its month written out.
 */
function tidy(text: string, ref: Date): string {
  return text
    .replace(/\b([ap])\.\s?m\b\.?/gi, (_, x: string) => `${x.toLowerCase()}m`)
    .replace(/\s*o'?\s?clock\b/gi, '')
    .replace(/(\b[a-z]+\s+)?\bthe (\d{1,2})(?:st|nd|rd|th)\b(\s+of\b)?/gi, (m, before: string | undefined, n: string, of: string | undefined) => {
      const day = Number(n);
      if (of || day < 1 || day > 31) return m;
      if (before && MONTH_WORD.test(before.trim())) return `${before}${day}`;
      const d = new Date(ref.getFullYear(), ref.getMonth() + (day < ref.getDate() ? 1 : 0), 1);
      return `${before ?? ''}${MONTHS[d.getMonth()]} ${day}`;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

const opts = { forwardDate: true };
const found = (text: string, ref: Date) => chrono.en.casual.parse(text, ref, opts);

/** Sentences, then "and"-joined parts when every part names its own date. */
function clauses(text: string, ref: Date): string[] {
  const sentences = text.split(/(?<=[.!?])\s+|\s*[;\n]+\s*/).map((s) => s.trim()).filter(Boolean);
  const out: string[] = [];
  for (const s of sentences) {
    const parts = s.split(/,?\s+(?:and then|and also|and|then|also|plus)\s+/i).map((p) => p.trim()).filter(Boolean);
    if (parts.length > 1 && parts.every((p) => found(p, ref).length)) out.push(...parts);
    else out.push(s);
  }
  // A sentence without a date belongs with its neighbour ("Dr. Smith. Thursday at 3").
  const merged: string[] = [];
  for (let i = 0; i < out.length; i++) {
    if (!found(out[i], ref).length && i + 1 < out.length) out[i + 1] = `${out[i]} ${out[i + 1]}`;
    else if (!found(out[i], ref).length && merged.length) merged[merged.length - 1] += ` ${out[i]}`;
    else merged.push(out[i]);
  }
  return merged;
}

const LEAD = [
  /^(?:so|okay|ok|um+|uh+|well|hey|alright|and|also|then|oh)\b[,\s]*/i,
  /^(?:please\s+)?(?:can you\s+|could you\s+)?(?:add|put|save|schedule|note|book|write down)\b\s*/i,
  /^(?:i|we)(?:'ve| have)? got\b\s*/i,
  /^(?:i|we)(?:'ll| will)? (?:have|need to go to|need to|have to go to|have to|am going to|are going to|'m going to|'re going to|go to)\b\s*/i,
  /^(?:i'm|we're|i am|we are) (?:going to|seeing|meeting|having)\b\s*/i,
  /^(?:i'm|we're|i am|we are)\b\s*/i,
  /^there(?:'s| is)\b\s*/i,
  /^(?:a|an|my|our|the)\b\s+/i,
];
const TAIL = [
  /,?\s*(?:and\s+)?remind me\b.*$/i,
  /\s*\b(?:to|on|in|into) (?:my|the) (?:calendar|schedule|agenda)\b/gi,
  /\s+\b(?:on|at|for|from|by|this|next|in|the|around|about|until|till|to|between|of|is|are|was)\s*$/i,
  /^\s*\b(?:on|at|for|from|by|this|next|in|around|about)\b\s+/i,
];

/** What is left of a clause once the date words are cut out, without filler. */
function titleOf(clause: string, cut: { index: number; text: string }[]): string {
  let t = clause;
  for (const c of [...cut].sort((a, b) => b.index - a.index)) t = `${t.slice(0, c.index)} ${t.slice(c.index + c.text.length)}`;
  t = t.replace(/\s+/g, ' ').trim();
  for (let i = 0; i < 4; i++) {
    for (const re of TAIL) t = t.replace(re, '').trim();
    for (const re of LEAD) t = t.replace(re, '').trim();
    t = t.replace(/^[\s,.;:!?-]+|[\s,.;:!?-]+$/g, '');
  }
  t = t.replace(/\s+,/g, ',').replace(/\s+/g, ' ');
  return t ? t[0].toUpperCase() + t.slice(1) : '';
}

/** Hours said without am/pm: 1 to 7 are afternoon or evening ("dentist at 3"). */
function withMeridiem(c: ParsedComponents): Date {
  const d = c.date();
  if (c.isCertain('hour') && !c.isCertain('meridiem')) {
    const h = c.get('hour') ?? d.getHours();
    if (h >= 1 && h <= 7) d.setHours(h + 12);
  }
  return d;
}

/**
 * Reads every event in what was said. With `day` (a day picked on the month
 * grid), events that name no day go on that day, and a clause with no date at
 * all becomes an all-day event there; without it, such clauses are left out.
 */
export function parseSpoken(said: string, ref = new Date(), day?: string): Draft[] {
  const text = tidy(said, ref);
  const out: Draft[] = [];
  for (const clause of clauses(text, ref)) {
    const rs = found(clause, ref);
    if (!rs.length) {
      const title = titleOf(clause, []);
      if (day && title) out.push({ title, date: day, start: null, end: null, endDate: null });
      continue;
    }
    // "Thursday, at 3pm" can come back as two results: a day and a time.
    const main = rs[0];
    let start = withMeridiem(main.start);
    let timed = main.start.isCertain('hour');
    let end = main.end ? withMeridiem(main.end) : null;
    const used = [main];
    for (const r of rs.slice(1)) {
      if (!timed && r.start.isCertain('hour') && !r.start.isCertain('day') && !r.start.isCertain('weekday')) {
        const t = withMeridiem(r.start);
        start = new Date(start.getFullYear(), start.getMonth(), start.getDate(), t.getHours(), t.getMinutes());
        timed = true;
        if (r.end) { const e = withMeridiem(r.end); end = new Date(start.getFullYear(), start.getMonth(), start.getDate(), e.getHours(), e.getMinutes()); }
        used.push(r);
      } else if (timed && !main.end && r.start.isCertain('hour') && !r.start.isCertain('day')) {
        // "from 2pm ... until 4pm"
        const t = withMeridiem(r.start);
        end = new Date(start.getFullYear(), start.getMonth(), start.getDate(), t.getHours(), t.getMinutes());
        used.push(r);
      }
    }
    const c = main.start;
    if (day && !c.isCertain('day') && !c.isCertain('weekday') && !c.isCertain('month')) {
      const [y, m, d] = day.split('-').map(Number);
      const move = (x: Date) => new Date(y, m - 1, d, x.getHours(), x.getMinutes());
      start = move(start);
      if (end) end = move(end);
    }
    if (end && timed && end <= start && isoDay(end) === isoDay(start)) end = new Date(end.getTime() + 12 * 3600_000);
    const endDay = end && isoDay(end) !== isoDay(start) ? isoDay(end) : null;
    out.push({
      title: titleOf(clause, used) || 'Event',
      date: isoDay(start),
      start: timed ? hm(start) : null,
      end: timed && end && !endDay ? hm(end) : null,
      endDate: endDay,
    });
  }
  return out;
}
