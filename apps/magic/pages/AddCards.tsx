import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { None, Trouble, Wait } from '../../../shared/bits';
import { useCollection } from '../../../shared/db';
import { useDebounced } from '../../../shared/hooks';
import { api } from '../api';
import { partTo } from '../collection';
import { CardTile } from '../components/CardModal';
import { OwnedSheet } from '../components/OwnedSheet';
import { decks, type Single } from '../decks';
import { passKeyboard } from '../keyboard';
import { OWNED, type Owned } from '../owned';

/** Any card by its name; a tap opens it, with its printings and how many of each are yours. */
export default function AddCards() {
  const [text, setText] = useState('');
  const [found, setFound] = useState<{ q: string; cards: Single[] | 'error' } | null>(null);
  const [tries, setTries] = useState(0);
  const [open, setOpen] = useState<Single | null>(null);
  const rows = useCollection<Owned>(OWNED);
  const q = useDebounced(text.trim(), 350);
  const field = useCallback((el: HTMLInputElement | null) => passKeyboard(el), []);
  useEffect(() => {
    if (q.length < 2) { setFound(null); return; }
    let alive = true;
    decks.singles(q).then((cards) => alive && setFound({ q, cards })).catch(() => alive && setFound({ q, cards: 'error' }));
    return () => { alive = false; };
  }, [q, tries]);
  const mine = useMemo(() => { const m = new Map<string, number>(); for (const o of rows ?? []) m.set(o.card, (m.get(o.card) ?? 0) + o.n); return m; }, [rows]);
  const last = useMemo(() => [...(rows ?? [])].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12), [rows]);
  const read = async (o: Owned) => { const card = (await api.cardsById([o.card]))[0]; if (card) setOpen({ card, pick: o.pick, n: o.n }); };
  return (
    <main className="page cards-page deck-add">
      <Link to={partTo('cards')} className="back-link">‹ Your cards</Link>
      <h1>Add cards</h1>
      <label className="find-box"><i className="ink" data-ico="search" aria-hidden /><input ref={field} className="input" type="search" value={text} placeholder="A card’s name" aria-label="A card’s name" autoCorrect="off" enterKeyHint="search" onChange={(e) => setText(e.target.value)} /></label>
      {q.length > 1 && (!found ? <Wait as="cards" n={6} />
        : found.cards === 'error' ? <Trouble onRetry={() => { setFound(null); setTries((t) => t + 1); }}>The cards aren’t loading right now.</Trouble>
          : !found.cards.length ? <None ico="search">No card by that name</None>
            : <div className="card-wall found">
              {found.cards.map((x) => <CardTile key={x.card.id} card={x.card} badge={mine.has(x.card.id) ? `${mine.get(x.card.id)} yours` : undefined} kind={mine.has(x.card.id) ? 'keep' : undefined} onClick={() => setOpen(x)} />)}
            </div>)}
      {q.length < 2 && last.length > 0 && <>
        <h2 className="sec-head">Added last</h2>
        <div className="card-wall owned-wall">{last.map((o) => <button key={o.id} type="button" className="owned-card" onClick={() => void read(o)} aria-label={`${o.name}, ${o.pick.setName}, ${o.n} yours`}><span className={`tile ${o.pick.foil ? 'foiled' : ''}`}>{o.pick.image ? <img src={o.pick.image} alt="" loading="lazy" /> : <span className="plain-card">{o.name}</span>}{o.n > 1 && <span className="count">{o.n}</span>}</span><small>{o.pick.set.toUpperCase()} {o.pick.number}{o.pick.foil ? ', foil' : ''}</small></button>)}</div>
      </>}
      {open && <OwnedSheet card={open.card} pick={open.pick} onClose={() => setOpen(null)} />}
    </main>
  );
}
