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

const WORD_HOURS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
};
const WORD_MINUTES: Record<string, string> = { 'oh five': '05', ten: '10', fifteen: '15', twenty: '20', thirty: '30', 'forty five': '45', 'forty-five': '45' };
const H = Object.keys(WORD_HOURS).join('|');
const MIN = 'oh five|fifteen|twenty|thirty|forty[ -]five|ten';
const WEEKDAY = '(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)';

/** "ten thirty" → "10:30", "two" → "2", as speech recognition sometimes writes times in words. */
function wordTime(hour: string, min?: string): string {
  const h = WORD_HOURS[hour.toLowerCase()];
  const m = min ? WORD_MINUTES[min.toLowerCase().replace('-', ' ')] ?? WORD_MINUTES[min.toLowerCase()] : undefined;
  return m ? `${h}:${m}` : String(h);
}

/**
 * Rewrites what speech recognition produces into what the date reader knows:
 * "10 a.m." → "10 am" (so the dots don't end a sentence); "o'clock" dropped;
 * times in words ("from ten thirty to two") and run together ("1030") as digits;
 * "this coming Tuesday" / "the next Tuesday" → "Tuesday" / "next Tuesday";
 * "the 15th" with no month → the next 15th, with its month written out;
 * "on call" → "on-call", so "on" is not taken for a date word.
 */
function tidy(text: string, ref: Date): string {
  return text
    .replace(/\b([ap])\.\s?m\b\.?/gi, (_, x: string) => `${x.toLowerCase()}m`)
    .replace(/\s*o'?\s?clock\b/gi, '')
    .replace(/\bon call\b/gi, 'on-call')
    .replace(new RegExp(`\\b(at|from|to|until|till|by|around|between|starting)\\s+(${H})(?:[\\s-]+(${MIN}))?\\b`, 'gi'),
      (_, w: string, h: string, m?: string) => `${w} ${wordTime(h, m)}`)
    .replace(new RegExp(`\\b(${H})(?:[\\s-]+(${MIN}))?\\s+(am|pm)\\b`, 'gi'), (_, h: string, m: string | undefined, ap: string) => `${wordTime(h, m)} ${ap}`)
    .replace(/\b(at|from|to|until|till|by|around|and|between)\s+(1[0-2]|0?[1-9])([0-5]\d)\b(?![,\d])/gi, (_, w: string, h: string, m: string) => `${w} ${Number(h)}:${m}`)
    .replace(new RegExp(`\\b(?:this|the)\\s+coming\\s+(${WEEKDAY})\\b`, 'gi'), '$1')
    .replace(new RegExp(`\\bcoming\\s+(${WEEKDAY})\\b`, 'gi'), '$1')
    .replace(new RegExp(`\\bthe\\s+next\\s+(${WEEKDAY})\\b`, 'gi'), 'next $1')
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

/** Whether a date component names a day (a date, a weekday, today/tomorrow…), not only a time. */
const namesDay = (c: ParsedComponents) => c.isCertain('day') || c.isCertain('weekday') || c.isCertain('month');
/** The time of `c` on the day of `base`. */
const atDay = (base: Date, c: ParsedComponents) => {
  const t = withMeridiem(c);
  return new Date(base.getFullYear(), base.getMonth(), base.getDate(), t.getHours(), t.getMinutes());
};
const HOUR = 3600_000;
const DAY_WORD = new RegExp(`${WEEKDAY}|\\b(?:tomorrow|tonight|today|next|weekend|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|\\d(?:st|nd|rd|th)\\b|\\d\\s*/\\s*\\d`, 'i');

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
    // The day and the time can come back as separate pieces, in either order
    // ("from 10:30 to two on next Tuesday", "Thursday, at 3pm"): take the day
    // from the piece that names one and the time from the piece that has one.
    const dayR = rs.find((r) => namesDay(r.start));
    const main = rs.find((r) => namesDay(r.start) && r.start.isCertain('hour')) ?? dayR ?? rs[0];
    let base = main.start.date();
    if (day && !dayR) { const [y, m, d] = day.split('-').map(Number); base = new Date(y, m - 1, d); }
    const used = new Set([main]);
    const timeR = main.start.isCertain('hour') ? main : rs.find((r) => r.start.isCertain('hour'));
    let start = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    let end: Date | null = null;
    let endDay: string | null = null;
    if (timeR) {
      used.add(timeR);
      start = atDay(base, timeR.start);
      if (timeR.end) {
        // An end with its own day runs over several days; an end that is only a time is the same day
        // (chrono moves "10:30 to 2" to 2 am the next day).
        // chrono copies the day onto the end too ("from 10:30 to 2 on next Tuesday"), so the event runs over
        // several days only when a day is named on both sides of "to" ("Friday 6 pm to Sunday 3 pm").
        const [startWords, ...endWords] = timeR.text.split(/\s+(?:to|until|till|through|thru)\s+|\s*[-–]\s*/i);
        if (DAY_WORD.test(startWords) && DAY_WORD.test(endWords.join(' ')) && isoDay(timeR.end.date()) !== isoDay(timeR.start.date())) endDay = isoDay(timeR.end.date());
        else end = atDay(base, timeR.end);
      } else {
        // "from 2pm ... until 4pm" as two pieces
        const er = rs.find((r) => !used.has(r) && r.start.isCertain('hour') && !namesDay(r.start));
        if (er) { end = atDay(base, er.start); used.add(er); }
      }
      if (end) {
        // "10:30 to 2": the end is in the afternoon. "10:30 to 2 pm": the start stays in the morning.
        if (end <= start && !(timeR.end ?? timeR.start).isCertain('meridiem') && isoDay(new Date(end.getTime() + 12 * HOUR)) === isoDay(end)) end = new Date(end.getTime() + 12 * HOUR);
        if (start >= end && start.getHours() >= 12 && !timeR.start.isCertain('meridiem')) start = new Date(start.getTime() - 12 * HOUR);
      }
    } else if (main.end && isoDay(main.end.date()) !== isoDay(main.start.date())) {
      endDay = isoDay(main.end.date());
    }
    out.push({
      title: titleOf(clause, [...used]) || 'Event',
      date: isoDay(start),
      start: timeR ? hm(start) : null,
      end: timeR && end ? hm(end) : null,
      endDate: endDay,
    });
  }
  return out;
}
