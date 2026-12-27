import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { None } from '../../../shared/bits';
import { useCollection } from '../../../shared/db';
import { matcher } from '../../../shared/find';
import { Modal } from '../../../shared/Modal';
import type { Card } from '../api';
import { api } from '../api';
import { CATEGORIES } from '../cards';
import { Light } from '../components/Deck';
import { Hoard } from '../components/Hoard';
import { ColorPicker } from '../components/Mana';
import { OwnedSheet } from '../components/OwnedSheet';
import { Parts } from '../components/Parts';
import { RateNote } from '../components/Prints';
import { wakeKeyboard } from '../keyboard';
import { money, useRate } from '../money';
import { OWNED, type Owned } from '../owned';
import { usePrices } from '../prices';

type Sort = 'new' | 'name' | 'price' | 'mana' | 'set';
const SORTS: [Sort, string][] = [['new', 'Newest first'], ['name', 'Name'], ['price', 'Price'], ['mana', 'Mana value'], ['set', 'Set']];
interface View { sort: Sort; cat: string; colors: string[]; foil: boolean }
const ALL: View = { sort: 'new', cat: '', colors: [], foil: false };
/** How the cards were last looked at: it stays while the app is open. */
let kept = ALL;
/** So many cards stand on the page at first, and so many more each time its end comes near. */
const STEP = 60;
const cardOf = (o: Owned) => ({ id: o.card, n: o.n, pick: o.pick });

/** The order, and what of the cards is shown. */
function ViewSheet({ v, set, cats, onClose }: { v: View; set: (v: View) => void; cats: string[]; onClose: () => void }) {
  return (
    <Modal narrow onClose={onClose}>
      <div className="view-sheet">
        <h2>Order</h2>
        <div className="chips">{SORTS.map(([k, name]) => <button key={k} type="button" className={`chip ${v.sort === k ? 'on' : ''}`} aria-pressed={v.sort === k} onClick={() => set({ ...v, sort: k })}>{name}</button>)}</div>
        <h2>Colors</h2>
        <ColorPicker value={v.colors} onChange={(colors) => set({ ...v, colors })} />
        {cats.length > 1 && <>
          <h2>Type</h2>
          <div className="chips">{cats.map((c) => <button key={c} type="button" className={`chip ${v.cat === c ? 'on' : ''}`} aria-pressed={v.cat === c} onClick={() => set({ ...v, cat: v.cat === c ? '' : c })}>{c}</button>)}</div>
        </>}
        <div className="chips"><button type="button" className={`chip ${v.foil ? 'on' : ''}`} aria-pressed={v.foil} onClick={() => set({ ...v, foil: !v.foil })}>Foil only</button></div>
        <div className="lead-acts two"><button type="button" className="btn" disabled={v.sort === ALL.sort && !v.cat && !v.colors.length && !v.foil} onClick={() => set(ALL)}>Clear</button><button type="button" className="btn primary" data-close onClick={onClose}>Show them</button></div>
      </div>
    </Modal>
  );
}

/** The single cards you own: what they are worth, found by name, in the order you like, with a price under each. */
export function OwnedCards() {
  const rows = useCollection<Owned>(OWNED);
  const [q, setQ] = useState('');
  const [v, setV] = useState(kept);
  const [n, setN] = useState(STEP);
  const [viewing, setViewing] = useState(false);
  const [open, setOpen] = useState<{ card: Card; o: Owned } | null>(null);
  useRate();
  const all = useMemo(() => rows?.map(cardOf), [rows]);
  const prices = usePrices(all);
  const set = (x: View) => { kept = x; setV(x); setN(STEP); };
  const shown = useMemo(() => {
    if (!rows) return [];
    const fits = q.trim() ? matcher(q) : null, cost = (o: Owned) => prices.one(cardOf(o)) ?? -1, name = (a: Owned, b: Owned) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    const by: Record<Sort, (a: Owned, b: Owned) => number> = {
      new: (a, b) => b.at.localeCompare(a.at), name, price: (a, b) => cost(b) - cost(a) || name(a, b), mana: (a, b) => a.cmc - b.cmc || name(a, b),
      set: (a, b) => a.pick.setName.localeCompare(b.pick.setName) || a.pick.number.localeCompare(b.pick.number, undefined, { numeric: true }),
    };
    return rows.filter((o) => (!v.cat || o.cat === v.cat) && (!v.foil || o.pick.foil) && (!v.colors.length || (v.colors.includes('C') && !o.colors.length) || o.colors.some((c) => v.colors.includes(c))) && (!fits || fits(`${o.name} ${o.pick.setName} ${o.pick.set}`))).sort(by[v.sort]);
  }, [rows, q, v, prices]);
  const end = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const io = new IntersectionObserver((s) => { if (s.some((x) => x.isIntersecting)) setN((k) => k + STEP); }, { rootMargin: '900px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const asked = useRef(0);
  useEffect(() => () => { asked.current = -1; }, []);
  const read = async (o: Owned) => { const me = ++asked.current, card = (await api.cardsById([o.card]))[0]; if (card && asked.current === me) setOpen({ card, o }); };

  if (!rows) return <main className="page projects-page collection-page"><Parts at="cards" /><div className="spinner" /></main>;
  if (!rows.length) return (
    <main className="page projects-page collection-page">
      <Parts at="cards" />
      <section className="lead first place">
        <Hoard />
        <h1>Your cards</h1>
        <p className="muted">The single cards you own, with what they are worth.</p>
        <div className="lead-acts two"><Link className="btn primary" to="/magic/collection/add" onClick={wakeKeyboard}>Add cards</Link><Link className="btn" to="/magic/collection/bring">Bring a list</Link></div>
      </section>
    </main>
  );
  const w = prices.worth(all!), count = rows.reduce((a, o) => a + o.n, 0), part = shown.reduce((a, o) => a + o.n, 0), some = !!(v.cat || v.colors.length || v.foil || q.trim());
  // The page stands in the light of the card worth the most.
  const best = rows.reduce<Owned | null>((b, o) => (o.pick.image && (prices.one(cardOf(o)) ?? 0) > (b ? prices.one(cardOf(b)) ?? 0 : 0) ? o : b), null);
  return (
    <main className="page cards-page collection-page owned-page">
      <Light src={best?.pick.image} colors={best?.colors} />
      <Parts at="cards" worth={{ figure: w.usd || !w.open ? money(w.usd) : null, of: `in ${count.toLocaleString()} card${count === 1 ? '' : 's'}` }} />
      <div className="lead-acts two"><Link className="btn primary" to="/magic/collection/add" onClick={wakeKeyboard}><i className="ink" data-ico="plus" aria-hidden />Add cards</Link><Link className="btn" to="/magic/collection/bring"><i className="ink" data-ico="list" aria-hidden />Bring a list</Link></div>
      <div className="find-row">
        <label className="find-box"><i className="ink" data-ico="search" aria-hidden /><input className="input" type="search" value={q} placeholder="Name or set" aria-label="Find one of your cards by its name or set" autoCorrect="off" enterKeyHint="search" onChange={(e) => { setQ(e.target.value); setN(STEP); }} /></label>
        <button type="button" className={`pebble ${v.cat || v.colors.length || v.foil ? 'on' : ''}`} aria-label="Order and filters" onClick={() => setViewing(true)}><i className="ink" data-ico="swap" aria-hidden /></button>
      </div>
      {some && <p className="small muted mid-line">{part.toLocaleString()} of {count.toLocaleString()}, {money(prices.worth(shown.map(cardOf)).usd)}</p>}
      {!shown.length && <None ico="search">None of your cards</None>}
      <div className="card-wall owned-wall">
        {shown.slice(0, n).map((o) => { const p = prices.one(cardOf(o)); return (
          <button key={o.id} type="button" className="owned-card" onClick={() => void read(o)} aria-label={`${o.name}, ${o.pick.setName}, ${o.n}${o.pick.foil ? ', foil' : ''}${p != null ? `, ${money(p)}` : ''}`}>
            <span className={`tile ${o.pick.foil ? 'foiled' : ''}`}>{o.pick.image ? <img src={o.pick.image} alt="" loading="lazy" /> : <span className="plain-card">{o.name}</span>}{o.n > 1 && <span className="count">{o.n}</span>}</span>
            <b>{p === undefined ? '…' : p === null ? 'No price' : money(p)}</b><small>{o.pick.set.toUpperCase()} {o.pick.number}{o.pick.foil ? ', foil' : ''}</small>
          </button>
        ); })}
      </div>
      {shown.length > n && <span key={n} ref={end} />}
      <div className="worth-note"><RateNote also={w.none ? `${w.none} card${w.none === 1 ? ' has' : 's have'} no price.` : undefined} /></div>
      {viewing && <ViewSheet v={v} set={set} cats={CATEGORIES.filter((c) => rows.some((o) => o.cat === c))} onClose={() => setViewing(false)} />}
      {open && <OwnedSheet card={open.card} pick={open.o.pick} onClose={() => setOpen(null)} />}
    </main>
  );
}
