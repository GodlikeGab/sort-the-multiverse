/**
 * What Wizards of the Coast say on their own pages, read from the pages' HTML: which sets are coming and
 * when, and every Secret Lair sale with its day, its drops and the cards in them. Only reading, no fetching:
 * the app asks for the pages through the relay (`timeline.ts`), `scripts/drops.mjs` asks for them directly.
 */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const two = (n: number) => String(n).padStart(2, '0');
const DATE = new RegExp(`\\b(${MONTHS.map((m) => `${m.slice(0, 3)}(?:${m.slice(3)})?`).join('|')})\\.? (\\d{1,2})(?:st|nd|rd|th)?\\b(?:,? (20\\d\\d))?`, 'g');
interface Found { day: string; year: boolean; at: number }
/** Every date named in a text. One without its year is the first such day from `from` on. */
export function datesIn(text: string, from: string): Found[] {
  return [...text.matchAll(DATE)].map((m) => {
    const md = `${two(MONTHS.findIndex((x) => x.startsWith(m[1].slice(0, 3))) + 1)}-${two(Number(m[2]))}`, y = Number(from.slice(0, 4));
    return { day: m[3] ? `${m[3]}-${md}` : `${y}-${md}` >= from ? `${y}-${md}` : `${y + 1}-${md}`, year: !!m[3], at: m.index };
  });
}

const ENTITY: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', reg: '®', trade: '™', hellip: '…' };
const decode = (s: string) => s.replace(/&(#x?[\da-f]+|\w+);/gi, (all, e: string) => (e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENTITY[e.toLowerCase()] ?? all));
/** A page as lines: a block is a line of its own, a word in italics stays in its sentence. A tag may hold a `>` between quotes. */
const TAG = /<!--[\s\S]*?-->|<\/?([a-z][\w-]*)(?:"[^"]*"|'[^']*'|[^'">])*>/gi;
const INLINE = new Set(['i', 'em', 'b', 'strong', 'span', 'a', 'u', 'sup', 'sub', 'auto-card', 'font', 'small']);
export const linesOf = (html: string): string[] => decode(html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, '').replace(/\s+/g, ' ').replace(TAG, (_, tag?: string) => (tag && INLINE.has(tag.toLowerCase()) ? '' : '\n')))
  .split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);

const clean = (s: string) => s.replace(/[®™©]/g, '').replace(/\s+/g, ' ').trim();

/** A set announced by name and day: "February 5, 2027", then its name, under *Upcoming Sets*. */
export interface Ahead { name: string; date: string }
export function setsAhead(html: string): Ahead[] {
  const all = linesOf(html), start = all.lastIndexOf('Upcoming Sets'), out: Ahead[] = [];
  if (start < 0) return out;
  for (let i = start + 1; i < all.length - 1; i++) {
    const [d] = datesIn(all[i], '2000-01-01');
    if (d?.year && all[i].length < 20) out.push({ date: d.day, name: clean(all[++i]).replace(/^Magic: The Gathering ?[|—–-] ?/, '') });
    else if (out.length && i > start + 60) break;
  }
  return out;
}

/** The names in the menu every one of their pages has: *Coming Soon*. */
export function comingSoon(html: string): string[] {
  const all = linesOf(html.slice(0, 400_000)), end = all.indexOf('Available Now'), start = all.lastIndexOf('Coming Soon', end);
  return start < 0 || end < 0 ? [] : all.slice(start + 1, end).map((n) => clean(n).replace(/^Magic: The Gathering ?[|—–-] ?/, ''));
}

/** The Secret Lair articles in the list of announcements. */
export interface Lead { kind: string; slug: string; title: string }
export function lairLeads(html: string): Lead[] {
  const out = new Map<string, Lead>();
  for (const m of html.matchAll(/href="[^"]*\/news\/(announcements|feature)\/([\w-]+)"[^>]*>\s*<h3[^>]*>([\s\S]*?)<\/h3>/g)) {
    const title = clean(linesOf(m[3]).join(' '));
    if (/secret lair|superdrop|chaos vault/i.test(title) && !NOT_A_SALE.test(m[2])) out.set(m[2], { kind: m[1], slug: m[2], title });
  }
  return [...out.values()];
}
export const NOT_A_SALE = /delay|update|what-is|shipping|storefronts|checking-back|print-error|statement|snake|terms-and|mtg-arena|wpn|festival|zeta-set/;

export interface DropCard { name: string; n: number; /** Its name on this printing. */ as?: string; /** Wizards' own picture of it. */ face?: string }
export interface Drop { name: string; cards: DropCard[]; /** What it costs, in US dollars: without foil, in foil. */ usd?: number; foil?: number }
/** One sale: the day it opens, and its drops. */
export interface Sale { slug: string; title: string; /** The day it opens. */ date: string; /** The day it was announced. */ told: string; drops: Drop[] }

const TITLE = [/^From the Chaos Vault: /i, /^Announcing /i, /^Secret Lair(?: Announces)?: /i, /^Secret Lair Drop Series: /i, /^Secret Lair Commander Deck: /i, /^(?:Secret Lair )?Chaos Vault(?: Commander)?: /i, /^Secret Lair (?:x |\| )?(?=\S)/i, /^Secret Lair$/i, /^Drop (?=[A-Z])/, /(?: Full)? Decklist$/i, / Commander$/, / Arrives? .*$/i];
const saleTitle = (s: string) => { const t = TITLE.reduce((x, r) => x.replace(r, ''), clean(s)); return t.charAt(0).toUpperCase() + t.slice(1); };
/** A headline that says it in a way no rule would find. */
const SAID: Record<string, string> = { 'Bring Two New Secret Lair Drops to Your Multiverse with Reality Fracture': 'Reality Fracture drops', 'The Latest Hit from Secret Lair (feat. Post Malone)': 'Post Malone', 'PlayStation — New Superdrop Lineup': 'PlayStation Superdrop', 'Secret Lair x PlayStation — New Superdrop Lineup': 'PlayStation Superdrop' };
/** What a sale is called: a superdrop by its own name, one drop by that drop, several of one world by that world. */
function called(title: string, drops: Drop[]): string {
  const whole = saleTitle(title), t = SAID[clean(title)] ?? whole.match(/Secret Lair(?:['’]s)?(?: with)?(?: the)? (.+)$/)?.[1] ?? whole;
  if (/drop\b/i.test(t.replace(/\bdrops\b/gi, ''))) return t;
  if (drops.length === 1) return drops[0].name;
  const worlds = new Set(drops.map((d) => (d.name.includes(': ') ? d.name.split(': ')[0] : '')));
  return worlds.size === 1 && !worlds.has('') ? [...worlds][0] : t;
}
export const dropName = (s: string) => clean(s).replace(/ :/g, ':').replace(/^Secret Lair (?:Presents: ?|Drop: ?|x |X )/, '').replace(/^Chaos Vault: /, '').replace(/^Secret Lair: /, '').replace(/ \| /g, ': ').replace(/ (?:Non-Foil|Foil|Rainbow Foil|Galaxy Foil|Confetti Foil|Halo Foil|Etched Foil)(?: Edition)?$/i, '').trim();
export const plainName = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export function readSale(html: string, slug: string): Sale | null {
  const main = html.match(/<article\b[\s\S]*?<\/article>/i)?.[0] ?? html.match(/<main\b[\s\S]*?<\/main>/i)?.[0] ?? html;
  const title = clean(linesOf(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '').join(' '));
  const all = linesOf(main), told = all.slice(0, 25).map((l) => (l.length < 20 ? datesIn(l, '2000-01-01')[0] : undefined)).find((d) => d?.year)?.day;
  if (!title || !told) return null;
  // The day it opens: the first one named after the day it was told, today or within two months. A window opens on its first day.
  const text = all.join('\n'), head = datesIn(text, '2000-01-01').find((d) => d.year)!.at;
  const date = datesIn(text, told).filter((d) => d.at !== head && d.day >= told && Date.parse(d.day) - Date.parse(told) < 63 * 86400_000).map((d) => d.day).sort()[0] ?? told;

  const faces = new Map<string, string>();
  for (const m of main.matchAll(/<magic-card\b((?:[^>"]|"[^"]*")*)>/gi)) {
    const at = (k: string) => m[1].match(new RegExp(`\\b${k}="([^"]*)"`))?.[1] ?? '', face = at('face');
    const name = plainName(decode(decode(at('caption')).split(/<br\s*\/?>/i)[0].replace(/<[^>]+>/g, '')));
    if (name && face.startsWith('https://media.wizards.com/') && !faces.has(name)) faces.set(name, face);
  }
  const drops: Drop[] = [];
  const parts = main.split(/<h[2-4]\b[^>]*>/i).slice(1);
  for (const p of parts) {
    const end = p.search(/<\/h[2-4]>/i), name = dropName(linesOf(p.slice(0, end)).join(' ')), body = linesOf(p.slice(end)), from = body.findIndex((l) => /^contents\b/i.test(l));
    if (!name || from < 0 || /\bbundle\b|\bdecklist$/i.test(name)) continue;
    const cards: DropCard[] = [];
    for (const l of body.slice(from + 1)) {
      if (/^price\b/i.test(l)) break;
      const m = l.match(/^(\d+)x (.+)$/);
      if (!m) continue; // "New-to-Magic design" stands between the cards
      const [, real, as] = m[2].match(/^(.+?)(?: as ["“](.+?)["”].*)?$/)!, plain = clean(real).replace(/ \((?:Reversible|Borderless|Foil|Double-Faced)[^)]*\)/i, '').replace(/\*+$/, '').trim(), face = faces.get(plainName(plain));
      if (/\bedition\b|\bbundle\b|\bpromo\b|\bdeck box\b|\bbooster|^ready-to-play\b|^(?:non-)?foil\b|\bfoil (?:cards|borderless)\b|\bcommander deck\b|display commander|^basic lands$/i.test(plain)) continue;
      cards.push({ name: plain, n: Number(m[1]), ...(as ? { as } : {}), ...(face ? { face } : {}) });
    }
    if (!cards.length || drops.some((d) => d.name === name)) continue;
    const price = (r: RegExp) => { const l = body.slice(from).find((x) => r.test(x)); const v = l?.match(/\$(\d+(?:\.\d\d)?)/)?.[1]; return v ? Number(v) : undefined; };
    const usd = price(/^(?:non-?foil|price)\b.*\$/i), foil = price(/^(?!non)[\w ]*foil\b.*\$/i);
    drops.push({ name, cards, ...(usd ? { usd } : {}), ...(foil ? { foil } : {}) });
  }
  return { slug, title: called(title, drops), date, told, drops };
}
