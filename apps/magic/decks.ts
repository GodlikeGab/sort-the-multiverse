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
import { fetchAny, isRealCard, searchFirstPage, toCard, toPick, toPrinting } from './scryfall';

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
  /** The precon it came from. */
  from?: { name: string; set: string };
}
/** A deck with what is known of its cards. */
export interface Opened { deck: OwnDeck; of: Map<string, Card>; count: number; size: number; colors: string[] }

export const countOf = (d: Pick<OwnDeck, 'cards'>) => d.cards.reduce((n, c) => n + c.n, 0);
export const standing = (count: number) => (count === SIZE ? `${SIZE} cards` : count < SIZE ? `${count} card${count === 1 ? '' : 's'}, ${SIZE - count} to go` : `${count} cards, ${count - SIZE} too many`);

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

async function known(ids: string[]): Promise<Map<string, Card>> {
  return steady(async () => {
    const store = (await getDb()).transaction('cards').store;
    const got = await Promise.all(ids.map((id) => store.get(id) as Promise<Card | undefined>));
    return new Map(got.flatMap((c) => (c ? [[c.id, c]] : [])));
  });
}
/** Keeps the texts of cards the phone does not have yet; one that is here keeps the picture you know. */
async function learn(cards: Card[]) {
  await steady(async () => {
    const tx = (await getDb()).transaction('cards', 'readwrite');
    for (const c of cards) { const had = (await tx.store.get(c.id)) as Card | undefined; if (!had || had.waiting) void tx.store.put(c); }
    await tx.done;
  });
}

const byName = (a: DeckCard, b: DeckCard) => categoryRank(a.cat) - categoryRank(b.cat) || a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
/** The picture of a card as it is in this deck. */
export const pictureOf = (d: OwnDeck, id: string, of: Map<string, Card>) => d.cards.find((c) => c.id === id)?.pick?.image ?? of.get(id)?.images.normal ?? null;

function opened(deck: OwnDeck, of: Map<string, Card>): Opened {
  const from = deck.leaders.length ? deck.leaders : deck.cards.map((c) => c.id);
  const colors = 'WUBRG'.split('').filter((c) => from.some((id) => of.get(id)?.colorIdentity.includes(c)));
  return { deck, of, count: countOf(deck), size: SIZE, colors };
}

/** What a list became: its cards, who leads, and the lines no card was found for. */
export interface Found { name?: string; leaders: string[]; cards: DeckCard[]; of: Map<string, Card>; lost: string[]; /** Cards that stood beside the deck, left out. */ beside: number }

const sameName = (raw: any, name: string) => { const n = bare(name), full = bare(raw.name); return full === n || full.split(' // ')[0] === n.split(' // ')[0]; };

/** Finds every line's card on Scryfall: first the printing it names, then the card by its name. */
async function lookUp(lines: Line[]): Promise<Map<Line, any>> {
  const got = new Map<Line, any>();
  const round = async (part: Line[], ask: (l: Line) => object | null, fits: (raw: any, l: Line) => boolean) => {
    const open = part.filter((l) => !got.has(l) && ask(l));
    const asks = [...new Map(open.map((l) => [JSON.stringify(ask(l)), ask(l)!])).values()];
    if (!asks.length) return;
    const cards = (await fetchAny(asks as Parameters<typeof fetchAny>[0])).filter(isRealCard);
    for (const l of open) { const c = cards.find((x) => fits(x, l)); if (c) got.set(l, c); }
  };
  await round(lines, (l) => (l.set && l.number ? { set: l.set, collector_number: l.number } : null), (c, l) => c.set === l.set && c.collector_number === l.number && (!l.name || sameName(c, l.name)));
  await round(lines, (l) => (l.set && l.name ? { name: l.name.split(' // ')[0], set: l.set } : null), (c, l) => c.set === l.set && sameName(c, l.name));
  await round(lines, (l) => (l.name ? { name: l.name } : null), (c, l) => sameName(c, l.name));
  await round(lines, (l) => (l.name.includes(' // ') ? { name: l.name.split(' // ')[0] } : null), (c, l) => sameName(c, l.name));
  return got;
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

export interface Precon { name: string; set: string; date: string; leaders: string[]; colors: string; list: string; }
/** The official Commander decks, the newest first (precons.json, made by scripts/precons.mjs). */
export const precons = async (): Promise<Precon[]> => ((await import('./precons.json')).default as (string | undefined)[][]).map(([name, set, date, leaders, colors, list]) => ({ name: name!, set: set!, date: date!, leaders: leaders!.split('|'), colors: colors!, list: list! }));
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
  async create(x: { name: string; leaders?: string[]; cards?: DeckCard[]; from?: OwnDeck['from'] }): Promise<string> {
    const d: OwnDeck = { id: uid(), name: x.name, createdAt: now(), leaders: x.leaders ?? [], cards: x.cards ?? [], ...(x.from ? { from: x.from } : {}) };
    await put(DECKS, d);
    return d.id;
  },
  async add(id: string, card: Card, n = 1) {
    await learn([card]);
    await edit(id, (d) => (d.cards.some((c) => c.id === card.id) ? withN(d, card.id, d.cards.find((c) => c.id === card.id)!.n + n) : { ...d, cards: [...d.cards, { id: card.id, name: card.name, cat: categoryOf(card.typeLine), n }].sort(byName) }));
  },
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
  rename: (id: string, name: string) => edit(id, (d) => ({ ...d, name })),
  setArt: (id: string, art: Art | null) => edit(id, (d) => ({ ...d, art })),
  async remove(id: string) { expectLess(); await remove(DECKS, id); },

  /** Cards to add, by a part of their name: those the commander's colors allow, the ones that begin with it first. */
  async find(q: string, colors: string[] | null): Promise<Card[]> {
    const words = q.trim().split(/\s+/).map((w) => `name:"${w.replace(/["“”]/g, '')}"`).join(' ');
    const page = await searchFirstPage(`${words} legal:commander game:paper${colors ? ` id<=${colors.join('') || 'c'}` : ''}`, 'name');
    const want = bare(q.trim());
    return page.cards.filter(isRealCard).map(toCard).sort((a, b) => Number(!bare(a.name).startsWith(want)) - Number(!bare(b.name).startsWith(want))).slice(0, 60);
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

/** The card on top of the deck: the picture you chose, else its commander as printed in it. */
export const faceOf = ({ deck, of }: Opened): string | null => deck.art?.card ?? deck.art?.image ?? (deck.leaders[0] ? pictureOf(deck, deck.leaders[0], of) : null);
