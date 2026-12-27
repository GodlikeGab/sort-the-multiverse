/**
 * Reads a decklist somebody pasted: ManaBox, Moxfield, Archidekt, Arena, a shop, or a list typed by
 * hand. Nothing is looked up here; a line becomes how many, which name and, where it says so, which
 * printing. What stands beside the deck (sideboard, maybes, tokens) is set apart.
 */
export interface Line { n: number; name: string; set?: string; number?: string; /** The printing's Scryfall id, where a list gives it. */ sid?: string; foil?: boolean; /** It may be a heading of the list's own: no card by that name is no loss. */ unsure?: boolean }
export interface DeckList { /** The name the list gives itself. */ name?: string; leaders: Line[]; main: Line[]; beside: Line[] }

const COUNT = String.raw`[\s:]*(\(\s*\d+\s*\)|\d+)?[\s:]*`;
const only = (words: string) => new RegExp(`^(${words})${COUNT}$`, 'i');
const LEADS = only('commanders?|command zone');
const BESIDE = only('side ?board|maybe ?board|maybe|considering|tokens?( & extras)?|companion|wish ?list|acquire ?board|attractions?|stickers?');
const HEADS = only('deck|main ?(board|deck)?|decklist|planeswalkers?|creatures?|artifacts?|instants?|sorcer(y|ies)|enchantments?|battles?|lands?|other|spells?');

/** `1x Sol Ring (C21) 263 *F* [Ramp] #tag`, or as little of it as there is. */
function read(text: string): (Line & { lead?: boolean; beside?: boolean }) | null {
  let t = text.trim();
  const at = /^(\d{1,3})\s*[xX×]?\s+(?=\S)/.exec(t);
  if (at) t = t.slice(at[0].length);
  const x: Line & { lead?: boolean; beside?: boolean } = { n: at ? Number(at[1]) : 1, name: '' };
  // What stands after the name, taken off from the end: tags, categories, colours, foil marks.
  for (let was = ''; was !== t;) {
    was = t;
    t = t.replace(/\s+\^[^^]*\^?$/, '').replace(/\s+#\S.*$/, '')
      .replace(/\s+\*(f|e|cmdr|foil|etched)\*$/i, (_, m: string) => { if (/cmdr/i.test(m)) x.lead = true; else x.foil = true; return ''; })
      .replace(/\s+\((foil|etched)\)$/i, () => { x.foil = true; return ''; })
      .replace(/\s+\[([^\]]*)\]$/, (all, m: string) => {
        if (/^commander\b/i.test(m)) x.lead = true;
        else if (/^(side|maybe)board\b/i.test(m) || /\{noDeck\}/i.test(m)) x.beside = true;
        else if (/^[A-Z0-9]{3,5}$/.test(m)) return ` (${m})`;
        else if (!m) return all;
        return '';
      }).trimEnd();
  }
  const print = /\s+\(([A-Za-z0-9_]{2,6})\)(?:\s+([^\s()[\]*]+))?$/.exec(t);
  if (print) {
    t = t.slice(0, print.index);
    x.set = print[1].toLowerCase();
    if (print[2]) x.number = print[2];
  }
  x.name = t.replace(/\s+\/\s+/, ' // ').replace(/[’‘]/g, '\'').trim();
  return x.name && x.n ? x : null;
}

const CARD = /^\d{1,3}\s*[xX×]?\s+\S/;
export function readList(text: string): DeckList {
  const lines = text.replace(/^\uFEFF/, '').split(/\r\n?|\n/).map((l) => l.trim());
  // Where lines begin with a figure, one without may be a heading; where none does, each is a card.
  const counted = lines.filter((l) => CARD.test(l)).length > 1;
  const out: DeckList = { leaders: [], main: [], beside: [] };
  const blocks: Line[][] = [[]]; // for a list that keeps its commander apart by an empty line only
  let part: 'leaders' | 'main' | 'beside' = 'main', headed = false, about = false;
  for (const l of lines) {
    if (!l) { about = false; blocks.push([]); continue; }
    if (/^about:?$/i.test(l)) { about = true; continue; }
    if (about) { const m = /^name:?\s+(.+)$/i.exec(l); if (m) out.name = m[1]; continue; }
    if (/^SB:/i.test(l)) { const x = read(l.slice(3)); if (x) out.beside.push(tidy(x)); continue; }
    const head = l.replace(/^(\/\/+|#+|=+|-+|\[)\s*/, '').replace(/[\]=\s-]+$/, ''), marked = /^(\/\/|#|=|-|\[)/.test(l);
    if (marked || LEADS.test(head) || BESIDE.test(head) || HEADS.test(head) || (!CARD.test(l) && /:$|\(\d+\)$/.test(l))) {
      part = LEADS.test(head) ? 'leaders' : BESIDE.test(head) ? 'beside' : 'main';
      headed = true;
      continue;
    }
    const x = read(l);
    if (!x) continue;
    if (counted && !CARD.test(l)) x.unsure = true;
    if (x.lead) out.leaders.push(tidy(x));
    else if (x.beside) out.beside.push(tidy(x));
    else { out[part].push(tidy(x)); blocks[blocks.length - 1].push(x); }
  }
  // "The commander, an empty line, the rest", or the other way round.
  const full = blocks.filter((b) => b.length), lone = full.find((b) => b.length <= 2 && b.every((x) => x.n === 1));
  if (!headed && !out.leaders.length && full.length === 2 && lone && full.some((b) => b.length > 20)) {
    out.leaders = lone.map(tidy);
    out.main = full.find((b) => b !== lone)!.map(tidy);
  }
  return out;
}
const tidy = ({ n, name, set, number, foil, unsure }: Line): Line => ({ n, name, ...(set ? { set } : {}), ...(number ? { number } : {}), ...(foil ? { foil } : {}), ...(unsure ? { unsure } : {}) });

/** One row of a table with commas (or semicolons, or tabs); a field in quotes may hold them, and line breaks. */
function rowsOf(text: string): string[][] {
  const t = text.replace(/^\uFEFF/, '').replace(/^"?sep=.*\r?\n/i, ''), first = t.slice(0, t.indexOf('\n') + 1 || undefined);
  const sep = [',', ';', '\t'].reduce((a, b) => (first.split(b).length > first.split(a).length ? b : a));
  const rows: string[][] = [[]];
  let field = '', quoted = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (quoted) { if (c !== '"') field += c; else if (t[i + 1] === '"') { field += c; i++; } else quoted = false; }
    else if (c === '"' && !field.trim()) { quoted = true; field = ''; }
    else if (c === sep) { rows.at(-1)!.push(field); field = ''; }
    else if (c === '\n') { rows.at(-1)!.push(field); rows.push([]); field = ''; }
    else if (c !== '\r') field += c;
  }
  rows.at(-1)!.push(field);
  return rows.filter((r) => r.some((x) => x.trim()));
}
const COLUMNS: [keyof Line | 'finish', RegExp][] = [
  ['n', /^(quantity|count|qty|amount|reg qty|total qty)$/], ['name', /^(card ?name|name|card)$/], ['sid', /^scryfall ?id$/],
  ['set', /^(set ?code|edition ?code|set|edition)$/], ['number', /^(collector ?number|card ?number|number|collector ?#)$/], ['finish', /^(foil|finish|printing|is ?foil)$/],
];
/**
 * A list of single cards: the table ManaBox, Moxfield, Archidekt, Deckbox or Dragon Shield exports (told
 * by its headings), else a plain list with a card on every line. A row without a name or an id is kept as a
 * line that finds nothing, so that it is named with what was not found.
 */
export function readCards(text: string): Line[] {
  const rows = rowsOf(text), heads = (rows[0] ?? []).map((h) => h.trim().toLowerCase().replace(/[_-]/g, ' '));
  const at = new Map<string, number>();
  for (const [key, re] of COLUMNS) { const i = heads.findIndex((h) => re.test(h)); if (i >= 0) at.set(key, i); }
  if (heads.length < 2 || !(at.has('name') || at.has('sid'))) { const l = readList(text); return [...l.leaders, ...l.main, ...l.beside]; }
  return rows.slice(1).flatMap((r): Line[] => {
    const v = (k: string) => (at.has(k) ? r[at.get(k)!]?.trim() ?? '' : ''), n = v('n') === '' ? 1 : Math.floor(Number(v('n')));
    if (!(n > 0)) return []; // none of it: a wish, or something that is no card
    const set = v('set').toLowerCase(), sid = v('sid').toLowerCase();
    return [{
      n, name: v('name').replace(/[’‘]/g, '\''), ...(/^[a-z0-9_]{2,6}$/.test(set) ? { set } : {}), ...(v('number') ? { number: v('number') } : {}),
      ...(/^[0-9a-f-]{36}$/.test(sid) ? { sid } : {}), ...(/^(foil|etched|true|yes|1|x)\b/i.test(v('finish')) || /\bfoil\b/i.test(v('finish').replace(/non-?foil/i, '')) ? { foil: true } : {}),
    }];
  });
}
