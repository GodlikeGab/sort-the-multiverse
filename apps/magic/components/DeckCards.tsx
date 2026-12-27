import { useCallback, useMemo, useState } from 'react';
import { lsKey } from '../../../shared/app';
import { priced } from '../collection';
import { pictureOf, type DeckCard, type Opened } from '../decks';
import { money, useRate } from '../money';
import { ORDERS, ordered, type Group, type Order } from '../order';
import { usePrices } from '../prices';
import { ManaCost } from './Mana';

/** So many cards are on a ledge at first: what is seen and a push further. Three ledges full of pictures made the page slow to open. */
export const FEW = 9;

/** How decks were last looked at: the same for all of them. */
interface View { by: Order; back: boolean; list: boolean }
const KEY = lsKey('deckview'), FIRST: View = { by: 'type', back: false, list: false };
const last = (): View => { try { const v = { ...FIRST, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') as View }; return ORDERS.some(([k]) => k === v.by) ? v : FIRST; } catch { return FIRST; } };

type Price = (c: DeckCard) => number | null | undefined;
interface Show { x: Opened; onOpen: (id: string) => void; /** Without it, no card has a price. */ price: Price | null }
const figure = (p: number | null | undefined, n = 1) => (p === undefined ? '…' : p === null ? '–' : money(p * n));
const said = (c: DeckCard, p: number | null | undefined) => `${c.n > 1 ? `${c.n} ` : ''}${c.name}${p != null ? `, ${money(p)}` : ''}`;

/** The end of what is shown: as it comes near, more is. */
function useMore(more: () => void, root = false) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const io = new IntersectionObserver((s) => { if (s.some((e) => e.isIntersecting)) more(); }, root ? { root: el.parentElement, rootMargin: '0px 500px' } : { rootMargin: '900px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
}

/** One card as a picture, how many there are on it, and what it costs under it. */
const Shown = ({ c, x, price, onOpen }: Show & { c: DeckCard }) => {
  const src = pictureOf(x.deck, c.id, x.of), p = price?.(c);
  return (
    <button type="button" className="owned-card" onClick={() => onOpen(c.id)} aria-label={said(c, p)}>
      <span className="tile">{src ? <img src={src} alt="" loading="lazy" /> : <span className="plain-card">{c.name}</span>}{c.n > 1 && <span className="count">{c.n}</span>}</span>
      {price && <b className={p == null ? 'none' : undefined}>{figure(p)}</b>}
    </button>
  );
};
const Head = ({ g, price }: { g: Group; price: Price | null }) => {
  const w = price ? g.cards.reduce((a, c) => a + (price(c) ?? 0) * c.n, 0) : 0;
  return <h2>{g.name}<span>{g.n}</span>{w > 0 && <small>{money(w)}</small>}</h2>;
};
/** A group on its ledge, the prices cut into the stone under the cards. */
function OnLedge({ g, ...show }: Show & { g: Group }) {
  const [n, setN] = useState(FEW), end = useMore(() => setN((k) => k + 36), true);
  return (
    <section className={`ledge marked ${show.price ? 'costs' : ''}`} aria-label={`${g.n} ${g.name.toLowerCase()}`}>
      <Head g={g} price={show.price} />
      <div>
        <div className="ledge-stone" aria-hidden />
        <div className="ledge-cards">{g.cards.slice(0, n).map((c) => <Shown key={c.id} c={c} {...show} />)}{g.cards.length > n && <span key={n} ref={end} className="ledge-end" />}</div>
      </div>
    </section>
  );
}
/** All of them on the page, where the order makes no groups. */
function Wall({ g, ...show }: Show & { g: Group }) {
  const [n, setN] = useState(60), end = useMore(() => setN((k) => k + 60));
  return <><div className="card-wall owned-wall">{g.cards.slice(0, n).map((c) => <Shown key={c.id} c={c} {...show} />)}</div>{g.cards.length > n && <span key={n} ref={end} />}</>;
}
/** Written out, as a list in a book is. */
const Written = ({ g, x, price, onOpen }: Show & { g: Group }) => (
  <section aria-label={g.name || 'The cards'}>
    {g.name && <Head g={g} price={price} />}
    <div className="rows">{g.cards.map((c) => { const p = price?.(c); return (
      <button key={c.id} type="button" className="line-row" onClick={() => onOpen(c.id)} aria-label={said(c, p)}>
        <b>{c.n}</b><span>{c.name}</span>{/* Of a card with two faces the front one: the line is for finding it. */}<ManaCost cost={x.of.get(c.id)?.manaCost?.split(' // ')[0]} />{price && <em className={p == null ? 'none' : undefined}>{figure(p, c.n)}</em>}
      </button>
    ); })}</div>
  </section>
);

/**
 * The cards of a deck: in pictures or as a list, in any order, either way round, each with its price.
 * `costs` is only for cards that are decided: a deck of the collection, or a project once it is one.
 */
export function DeckCards({ x, onOpen, costs = true }: { x: Opened; onOpen: (id: string) => void; costs?: boolean }) {
  const [v, setV] = useState(last);
  const asked = useMemo(() => (costs ? priced(x) : undefined), [x, costs]);
  const prices = usePrices(asked);
  useRate();
  const set = (to: Partial<View>) => setV((was) => { const now = { ...was, ...to }; try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* until it is closed */ } return now; });
  const by = !costs && v.by === 'price' ? 'type' : v.by;
  const may = useMemo(() => new Set(asked?.map((c) => c.id)), [asked]);
  const price = useMemo<Price | null>(() => (costs ? (c) => (may.has(c.id) ? prices.one(c) : null) : null), [costs, may, prices]);
  const groups = useMemo(() => ordered(x.deck.cards, x.of, by, v.back, price ?? (() => null)), [x, by, v.back, price]);
  if (!x.deck.cards.length) return null;
  const show = { x, onOpen, price };
  return (
    <section className="deck-cards" aria-label="Its cards">
      <div className="order-row">
        <button type="button" className="pebble" aria-label={v.list ? 'Show pictures' : 'Show a list'} onClick={() => set({ list: !v.list })}><i className="ink" data-ico={v.list ? 'cards' : 'list'} aria-hidden /></button>
        <label className="btn order-pick"><span>{ORDERS.find(([k]) => k === by)![1]}</span><i className="go" aria-hidden /><select value={by} aria-label="Order of the cards" onChange={(e) => set({ by: e.target.value as Order, back: false })}>{ORDERS.filter(([k]) => costs || k !== 'price').map(([k, name]) => <option key={k} value={k}>{name}</option>)}</select></label>
        <button type="button" className={`pebble ${v.back ? 'on' : ''}`} aria-pressed={v.back} aria-label="The other way round" onClick={() => set({ back: !v.back })}><i className="ink turn" data-ico="swap" aria-hidden /></button>
      </div>
      {v.list ? <div className="written" key={`l${by}`}>{groups.map((g) => <Written key={g.name} g={g} {...show} />)}</div>
        : groups.length === 1 && !groups[0].name ? <Wall key={by} g={groups[0]} {...show} />
          : <div className="ledges" key={by}>{groups.map((g) => <OnLedge key={g.name} g={g} {...show} />)}</div>}
    </section>
  );
}
