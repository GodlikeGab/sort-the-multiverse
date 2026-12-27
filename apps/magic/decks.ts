/**
 * Decks you own or build by hand: a precon, a list pasted in, or cards added one by one. They are not
 * projects (nothing is sorted) and not a collection (what you own at large): a deck is its cards, each
 * with how many and which printing. Kept in the `decks` collection of the `items` store (shared/db.ts),
 * so they are backed up with everything else; the card texts lie in `cards`, as a project's do.
 */
import { change, get, list, put, remove, uid } from '../../shared/db';
import { expectLess } from '../../shared/autosave';
import { bare } from '../../shared/find';
import { fail, getDb, now, steady } from '../../shared/store';
import type { Card, PrintingPick } from './api';
import { CATEGORIES, categoryOf, categoryRank, type Category } from './cards';
import type { DeckList, Line } from './decklist';
import type { Idea } from './ideas';
import { BASICS, shareLands } from './lands';
import { fetchAny, isRealCard, searchFirstPage, toCard, toPick, toPrinting, type Asked } from './scryfall';

export const DECKS = 'decks';
const SIZE = 100;

export interface DeckCard { /** Its Scryfall oracle id. */ id: string; name: string; cat: Category; n: number; /** The printing in the deck; without one, any. */ pick?: PrintingPick }
export interface Art { image: string; card?: string; label: string }
export interface OwnDeck {
  id: string; name: string; createdAt: string;
  /** The commander, or two of them: ids of cards in the deck. */
  leaders: string[];
  cards: DeckCard[];
  /** The picture you chose; without one, the commander. */
  art?: Art | null;
  /** What it is about, in the owner's own words. */
  tags?: string[];
  /** The ready-made deck it came from, and what kind that was where it is no Commander deck. */
  from?: { name: string; set: string; kind?: string };
  /** Where it stands in the collection; older decks have none written (`shelfOf`). */
  shelf?: Shelf;
  /** Begun in the Forge, and how: it stands there until it is a deck of a hundred. */
  forge?: Way;
  /** What the Apprentice was told. */
  idea?: Idea | null;
}
/** The ways to forge a deck beside the swiping (the Hammer, which is a project). */
export type Way = 'blueprint' | 'anvil' | 'apprentice';
/** Still in the Forge: not a hundred cards yet, or too many. */
export const forging = (d: OwnDeck) => !!d.forge && countOf(d) !== SIZE;
/** The three places a deck can stand in: your own Commander decks, precons, decks for other ways to play. */
export type Shelf = 'decks' | 'precons' | 'other';
/** A deck from before there were three: a precon says so itself, and one with no commander, long complete but no hundred, is for another way to play. */
export function shelfOf(d: OwnDeck): Shelf {
  if (d.shelf) return d.shelf;
  const n = countOf(d);
  return d.from ? 'precons' : !d.leaders.length && n >= 40 && n !== SIZE ? 'other' : 'decks';
}
/** A deck with what is known of its cards. */
export interface Opened { deck: OwnDeck; of: Map<string, Card>; count: number; size: number; colors: string[]; /** A project that is finished: it lives in the Forge, and is only shown here. */ project?: number }

const LANDS = new Set(Object.values(BASICS));
export const isBasic = (c: Pick<DeckCard, 'name'>) => LANDS.has(c.name);
export const countOf = (d: Pick<OwnDeck, 'cards'>) => d.cards.reduce((n, c) => n + c.n, 0);
export const standing = (count: number, size = SIZE) => (size !== SIZE ? `${count} card${count === 1 ? '' : 's'}` : count === SIZE ? `${SIZE} cards` : count < SIZE ? `${count} card${count === 1 ? '' : 's'}, ${SIZE - count} to go` : `${count} cards, ${count - SIZE} too many`);

const front = (c: Card) => (c.typeLine ?? '').split('//')[0];
const says = (c: Card) => (c.faces?.[0]?.oracleText ?? c.oracleText ?? '');
/** May this card lead a deck? A legendary creature, a legendary vehicle or spacecraft that fights, or one that says so. */
export const canLead = (c: Card | undefined) => !!c && ((/\bLegendary\b/.test(front(c)) && (/\bCreature\b/.test(front(c)) || (/\b(Vehicle|Spacecraft)\b/.test(front(c)) && c.power != null))) || /can be your commander/i.test(says(c)) || isBackground(c));
const isBackground = (c: Card) => /\bBackground\b/.test(front(c));
/** Two that may lead together. */
export function paired(a: Card | undefined, b: Card | undefined): boolean {
  if (!a || !b || a.id === b.id) return false;
  const one = (x: Card, y: Card) => {
    const t = says(x), named = /Partner with ([^\n(]+)/.exec(t)?.[1].trim();
    if (named) return y.name === named;
    if (/Choose a Background/i.test(t)) return isBackground(y);
    if (/Doctor['’]s companion/i.test(t)) return /\bTime Lord Doctor\b/.test(front(y));
    const kind = /(?:^|\n)(Partner(?:—[^\n(]+)?|Friends forever)(?=\s*(?:\(|\n|$))/i.exec(t)?.[1].trim();
    return !!kind && says(y).includes(kind) && !/Partner with/.test(says(y));
  };
  return one(a, b) || one(b, a);
}

export async function known(ids: string[]): Promise<Map<string, Card>> {
  return steady(async () => {
    const store = (await getDb()).transaction('cards').store;
    const got = await Promise.all(ids.map((id) => store.get(id) as Promise<Card | undefined>));
    return new Map(got.flatMap((c) => (c ? [[c.id, c]] : [])));
  });
}
/** Keeps the texts of cards the phone does not have yet; one that is here keeps the picture you know. */
export async function learn(cards: Card[]) {
  await steady(async () => {
    const tx = (await getDb()).transaction('cards', 'readwrite');
    for (const c of cards) { const had = (await tx.store.get(c.id)) as Card | undefined; if (!had || had.waiting) void tx.store.put(c); }
    await tx.done;
  });
}

const byName = (a: DeckCard, b: DeckCard) => categoryRank(a.cat) - categoryRank(b.cat) || a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
/** The picture of a card as it is in this deck. */
export const pictureOf = (d: OwnDeck, id: string, of: Map<string, Card>) => d.cards.find((c) => c.id === id)?.pick?.image ?? of.get(id)?.images.normal ?? null;

export function opened(deck: OwnDeck, of: Map<string, Card>): Opened {
  const from = deck.leaders.length ? deck.leaders : deck.cards.map((c) => c.id);
  const colors = 'WUBRG'.split('').filter((c) => from.some((id) => of.get(id)?.colorIdentity.includes(c)));
  const count = countOf(deck);
  return { deck, of, count, size: shelfOf(deck) === 'other' ? count : SIZE, colors }; // other ways to play have sizes of their own
}

/** What a list became: its cards, who leads, and the lines no card was found for. */
export interface Found { name?: string; leaders: string[]; cards: DeckCard[]; of: Map<string, Card>; lost: string[]; /** Cards that stood beside the deck, left out. */ beside: number }

const sameName = (raw: any, name: string) => { const n = bare(name), full = bare(raw.name); return full === n || full.split(' // ')[0] === n.split(' // ')[0]; };

/** Finds every line's card on Scryfall: first the printing it names, then the card by its name. `heard`: lines found so far. */
async function lookUp(lines: Line[], heard?: (n: number) => void): Promise<Map<Line, any>> {
  const got = new Map<Line, any>();
  const names = (s: string) => { const n = bare(s); return [n, n.split(' // ')[0]]; };
  const round = async (part: Line[], ask: (l: Line) => object | null, fits: (raw: any, l: Line) => boolean) => {
    const open = part.filter((l) => !got.has(l) && ask(l));
    const asks = [...new Map(open.map((l) => [JSON.stringify(ask(l)), ask(l)!])).values()] as Asked[];
    for (let i = 0; i < asks.length; i += 750) { // a long list says how far it is
      const by = new Map<string, any[]>(), put = (k: string, c: any) => { const had = by.get(k); if (!had) by.set(k, [c]); else if (had.at(-1) !== c) had.push(c); };
      for (const c of (await fetchAny(asks.slice(i, i + 750))).filter(isRealCard)) { put(c.id, c); put(`${c.set} ${c.collector_number}`, c); for (const k of names(c.name)) put(k, c); }
      for (const l of open) {
        if (got.has(l)) continue;
        const c = [l.sid, `${l.set} ${l.number}`, ...names(l.name)].flatMap((k) => (k && by.get(k)) || []).find((x) => fits(x, l));
        if (c) got.set(l, c);
      }
      heard?.(got.size);
    }
  };
  await round(lines, (l) => (l.sid ? { id: l.sid } : null), (c, l) => c.id === l.sid);
  await round(lines, (l) => (l.set && l.number ? { set: l.set, collector_number: l.number } : null), (c, l) => c.set === l.set && c.collector_number === l.number && (!l.name || sameName(c, l.name)));
  await round(lines, (l) => (l.set && l.name ? { name: l.name.split(' // ')[0], set: l.set } : null), (c, l) => c.set === l.set && sameName(c, l.name));
  await round(lines, (l) => (l.name ? { name: l.name } : null), (c, l) => sameName(c, l.name));
  await round(lines, (l) => (l.name.includes(' // ') ? { name: l.name.split(' // ')[0] } : null), (c, l) => sameName(c, l.name));
  return got;
}

/** A line of a list of single cards, with its printing: the one it names, else the one Scryfall shows. */
export interface Single { card: Card; pick: PrintingPick; n: number }
export interface Singles { cards: Single[]; lost: string[]; /** Cards whose own printing is not at Scryfall: they are there in another. */ moved: string[] }
export async function findSingles(lines: Line[], heard?: (n: number) => void): Promise<Singles> {
  const moved = new Set<string>(), got = await lookUp(lines, heard), out = new Map<string, Single>(), fresh = new Map<string, Card>();
  for (const l of lines) {
    const raw = got.get(l);
    if (!raw) continue;
    const card = toCard(raw), pick = toPick(toPrinting(raw), !!l.foil), k = `${pick.scryfallId}${pick.foil ? '*' : ''}`, had = out.get(k);
    fresh.set(card.id, card);
    if (l.set && l.number && l.sid !== pick.scryfallId && (pick.set !== l.set || pick.number !== l.number)) moved.add(card.name);
    if (had) had.n += l.n; else out.set(k, { card, pick, n: l.n });
  }
  await learn([...fresh.values()]);
  return { cards: [...out.values()], moved: [...moved], lost: [...new Set(lines.filter((l) => !got.has(l) && !l.unsure).map((l) => l.name || `${l.set ?? ''} ${l.number ?? ''}`.trim() || l.sid || 'A line without a name'))] };
}

/** Turns a list read by `readList` into cards. Nothing is saved but the texts of its cards. */
export async function findList(l: DeckList): Promise<Found> {
  const lines = [...l.leaders, ...l.main], got = await lookUp(lines);
  const cards = new Map<string, DeckCard>(), fresh = new Map<string, Card>();
  for (const x of lines) {
    const raw = got.get(x);
    if (!raw) continue;
    const c = toCard(raw), was = cards.get(c.id);
    fresh.set(c.id, c);
    // The printing is the deck's own only where the list named it.
    const pick = x.set && raw.set === x.set ? toPick(toPrinting(raw), !!x.foil) : undefined;
    if (was) { was.n += x.n; was.pick ??= pick; } else cards.set(c.id, { id: c.id, name: c.name, cat: categoryOf(c.typeLine), n: x.n, ...(pick ? { pick } : {}) });
  }
  await learn([...fresh.values()]);
  const leaders = [...new Set(l.leaders.flatMap((x) => (got.has(x) ? [toCard(got.get(x)).id] : [])))].slice(0, 2);
  return {
    name: l.name, leaders, cards: [...cards.values()].sort(byName), of: fresh,
    lost: [...new Set(lines.filter((x) => !got.has(x) && !x.unsure).map((x) => x.name || `${x.set} ${x.number}`))],
    beside: l.beside.reduce((n, x) => n + x.n, 0),
  };
}

export interface Precon { name: string; set: string; date: string; leaders: string[]; colors: string; list: string; /** What it is, where it is no Commander deck. */ kind?: string }
/** The official Commander decks, the newest first (precons.json, made by scripts/precons.mjs). */
export const precons = async (): Promise<Precon[]> => ((await import('./precons.json')).default as (string | undefined)[][]).map(([name, set, date, leaders, colors, list]) => ({ name: name!, set: set!, date: date!, leaders: leaders!.split('|'), colors: colors!, list: list! }));
/** The decks sold ready-made for other ways to play: duel decks, challengers, planechase, starter kits, Dandân. */
export const sideDecks = async (): Promise<Precon[]> => ((await import('./sidedecks.json')).default as (string | undefined)[][]).map(([name, set, date, kind, colors, list]) => ({ name: name!, set: set!, date: date!, leaders: [], colors: colors!, list: list!, kind: kind! }));
/** `c21:263,5f,300x3;plst:SOI-243`: sets, and in each the numbers with how many and whether foil. The commander stands before the bar. */
export function preconList(p: Precon): DeckList {
  const part = (t: string): Line[] => t.split(';').filter(Boolean).flatMap((s) => {
    const at = s.indexOf(':'), set = s.slice(0, at);
    return s.slice(at + 1).split(',').map((x) => { const m = /^(.+?)(\*)?(?:\+(\d+))?$/.exec(x)!; return { n: Number(m[3] ?? 1), name: '', set, number: m[1], ...(m[2] ? { foil: true } : {}) }; });
  });
  const [lead, rest] = p.list.split('|');
  return { name: p.name, leaders: part(lead), main: part(rest), beside: [] };
}

/** The pictures of a precon's commanders. */
export const preconFaces = async (p: Precon): Promise<(string | null)[]> => {
  const asked = preconList(p).leaders, got = await lookUp(asked);
  return asked.map((l) => (got.has(l) ? toPrinting(got.get(l)).image : null));
};

const wordsOf = (q: string) => q.trim().split(/\s+/).map((w) => `name:"${w.replace(/["“”]/g, '')}"`).join(' ');
/** The ones that begin with what was typed stand first. */
const first = <T,>(q: string, all: T[], name: (x: T) => string) => { const want = bare(q.trim()), late = (x: T) => Number(!bare(name(x)).startsWith(want)); return all.sort((a, b) => late(a) - late(b)).slice(0, 60); };

const edit = async (id: string, to: (d: OwnDeck) => OwnDeck) => change<OwnDeck>(DECKS, id, (d) => d && to(d));
const withN = (d: OwnDeck, id: string, n: number): OwnDeck => ({ ...d, cards: d.cards.flatMap((c) => (c.id !== id ? [c] : n > 0 ? [{ ...c, n }] : [])), leaders: n > 0 ? d.leaders : d.leaders.filter((x) => x !== id) });

export const decks = {
  async all(): Promise<Opened[]> {
    const ds = (await list<OwnDeck>(DECKS)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const of = await known([...new Set(ds.flatMap((d) => (d.leaders.length ? d.leaders : d.cards.map((c) => c.id))))]);
    return ds.map((d) => opened(d, of));
  },
  async open(id: string): Promise<Opened> {
    const d = (await get<OwnDeck>(DECKS, id)) ?? fail('This deck isn’t here any more');
    return opened(d, await known(d.cards.map((c) => c.id)));
  },
  /** A new deck, saved at once. */
  async create(x: { name: string; leaders?: string[]; cards?: DeckCard[]; from?: OwnDeck['from']; shelf?: Shelf; forge?: Way }): Promise<string> {
    const d: OwnDeck = { id: uid(), name: x.name, createdAt: now(), leaders: x.leaders ?? [], cards: x.cards ?? [], ...(x.from ? { from: x.from } : {}), shelf: x.shelf ?? (x.from ? 'precons' : 'decks'), ...(x.forge ? { forge: x.forge } : {}) };
    await put(DECKS, d);
    return d.id;
  },
  /** One more of a card, in the printing it is given in where it was not there yet. */
  async add(id: string, card: Card, n = 1, pick?: PrintingPick) {
    await learn([card]);
    await edit(id, (d) => (d.cards.some((c) => c.id === card.id) ? withN(d, card.id, d.cards.find((c) => c.id === card.id)!.n + n) : { ...d, cards: [...d.cards, { id: card.id, name: card.name, cat: categoryOf(card.typeLine), n, ...(pick ? { pick } : {}) }].sort(byName) }));
  },
  /** Several at once, those that are there already left as they are. Gives back what puts it all right again. */
  async addAll(id: string, cards: Card[], basics = 0) {
    await learn(cards);
    let was: DeckCard[] = [];
    await edit(id, (d) => {
      was = d.cards;
      const there = new Set(d.cards.map((c) => c.id));
      return { ...d, cards: [...d.cards, ...cards.filter((c) => !there.has(c.id)).map((c) => ({ id: c.id, name: c.name, cat: categoryOf(c.typeLine), n: 1 }))].sort(byName) };
    });
    if (basics) await decks.setLands(id, basics + was.filter(isBasic).reduce((n, c) => n + c.n, 0));
    return () => edit(id, (d) => ({ ...d, cards: was }));
  },
  /** So many basic lands in all, shared among the deck's colors by what its cards cost. */
  async setLands(id: string, n: number) {
    const { deck, of, colors } = await decks.open(id), own = colors.length ? colors : ['C'];
    const costs = deck.cards.filter((c) => !isBasic(c)).flatMap((c) => Array.from({ length: c.n }, () => of.get(c.id)?.manaCost ?? null));
    const want = shareLands(own, costs, n), had = new Map(deck.cards.filter(isBasic).map((c) => [c.name, c]));
    const missing = Object.keys(want).filter((name) => want[name] && !had.has(name));
    const fresh = missing.length ? (await fetchAny(missing.map((name) => ({ name })))).map(toCard) : [];
    if (fresh.length < missing.length) fail('The basic lands aren’t loading right now');
    await learn(fresh);
    await edit(id, (d) => ({ ...d, cards: [...d.cards.filter((c) => !isBasic(c)), ...Object.entries(want).flatMap(([name, k]): DeckCard[] => {
      const c = had.get(name), f = fresh.find((x) => x.name === name);
      return !k ? [] : c ? [{ ...c, n: k }] : f ? [{ id: f.id, name, cat: 'Lands', n: k }] : [];
    })].sort(byName) }));
  },
  setIdea: (id: string, idea: Idea | null) => edit(id, (d) => ({ ...d, idea })),
  /** One more or less of a card as it stands in storage; the last one gone takes the card out. */
  step: (id: string, cardId: string, by: number) => edit(id, (d) => withN(d, cardId, Math.max(0, (d.cards.find((c) => c.id === cardId)?.n ?? 0) + by))),
  /** Puts a card back as it was before it was taken out. */
  putBack: (id: string, was: DeckCard, led: boolean) => edit(id, (d) => ({ ...d, cards: [...d.cards.filter((c) => c.id !== was.id), was].sort(byName), leaders: led && !d.leaders.includes(was.id) ? [...d.leaders, was.id].slice(0, 2) : d.leaders })),
  /** This card leads the deck: beside the one that does, where the two may, else in its place. */
  async lead(id: string, card: Card) {
    const { deck, of } = await decks.open(id);
    const beside = deck.leaders.length === 1 && paired(of.get(deck.leaders[0]), card);
    await edit(id, (d) => ({ ...d, leaders: beside ? [...d.leaders, card.id] : [card.id] }));
  },
  setPick: (id: string, cardId: string, pick: PrintingPick) => edit(id, (d) => ({ ...d, cards: d.cards.map((c) => (c.id === cardId ? { ...c, pick } : c)) })),
  stand: (id: string, shelf: Shelf) => edit(id, (d) => ({ ...d, shelf })),
  rename: (id: string, name: string) => edit(id, (d) => ({ ...d, name })),
  setTags: (id: string, tags: string[]) => edit(id, (d) => ({ ...d, tags })),
  setArt: (id: string, art: Art | null) => edit(id, (d) => ({ ...d, art })),
  async remove(id: string) { expectLess(); await remove(DECKS, id); },

  /** Any card by a part of its name, in the printing Scryfall shows for it. */
  async singles(q: string): Promise<Single[]> {
    const page = await searchFirstPage(`${wordsOf(q)} game:paper`, 'name');
    return first(q, page.cards.filter(isRealCard).map((raw) => ({ card: toCard(raw), pick: toPick(toPrinting(raw), false), n: 0 })), (x) => x.card.name);
  },
  /** Cards to add, by a part of their name: those the commander's colors allow, the ones that begin with it first. `any`: also what Commander does not. */
  async find(q: string, colors: string[] | null, any?: boolean): Promise<Card[]> {
    const page = await searchFirstPage(`${wordsOf(q)}${any ? '' : ' legal:commander'} game:paper${colors ? ` id<=${colors.join('') || 'c'}` : ''}`, 'name');
    return first(q, page.cards.filter(isRealCard).map(toCard), (c) => c.name);
  },
};

/** The list as ManaBox reads it, in the form a project's has (`exportDeck` in store.ts). */
export function listOf(d: OwnDeck): { text: string; fileName: string } {
  const line = (c: DeckCard) => `${c.n} ${c.name}${c.pick ? ` (${c.pick.set.toUpperCase()}) ${c.pick.number}` : ''}`;
  const lead = d.cards.filter((c) => d.leaders.includes(c.id)), rest = d.cards.filter((c) => !d.leaders.includes(c.id));
  const parts = [['COMMANDER', lead] as const, ...CATEGORIES.map((cat) => [cat.toUpperCase(), rest.filter((c) => c.cat === cat)] as const)];
  return {
    text: parts.filter(([, cs]) => cs.length).map(([name, cs]) => [`// ${name}`, ...cs.map(line)].join('\n')).join('\n\n'),
    fileName: `${d.name.replace(/[\\/:*?"<>|\s]+/g, ' ').trim() || 'deck'}.txt`,
  };
}

/** The card on top of the deck: the picture you chose, else its commander as printed in it; where nobody leads, the card it is about: the one it has most of, the rarer first. */
export const faceOf = ({ deck, of }: Opened): string | null => deck.art?.card ?? deck.art?.image ?? (deck.leaders[0] ? pictureOf(deck, deck.leaders[0], of) : faceless(deck, of));
const RARE = ['common', 'uncommon', 'rare', 'mythic'];
function faceless(deck: OwnDeck, of: Map<string, Card>): string | null {
  const worth = (c: DeckCard) => (c.n > 4 ? c.n * 100 : 0) + RARE.indexOf(of.get(c.id)?.rarity ?? '') * 10 + (c.cat === 'Planeswalkers' ? 5 : c.cat === 'Creatures' ? 3 : 0) + Math.min(4, c.n) / 10;
  const best = deck.cards.filter((c) => c.cat !== 'Lands').reduce<DeckCard | null>((a, c) => (!a || worth(c) > worth(a) ? c : a), null);
  return best && pictureOf(deck, best.id, of);
}
