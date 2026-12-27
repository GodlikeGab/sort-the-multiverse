import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Gone, None, Trouble, Wait } from '../../../shared/bits';
import { Crown } from '../../../shared/Crown';
import { useDebounced } from '../../../shared/hooks';
import { say } from '../../../shared/say';
import type { Card } from '../api';
import { CardTile } from '../components/CardModal';
import { Light } from '../components/Deck';
import { ManaCost } from '../components/Mana';
import { CATEGORIES } from '../cards';
import { DeckCardSheet } from '../components/DeckCardSheet';
import { decks, faceOf, shelfOf, standing, type Opened } from '../decks';
import { passKeyboard } from '../keyboard';

/** The deck written out by type, as a list in a book is: a tap opens a card. */
function Written({ x, onOpen }: { x: Opened; onOpen: (id: string) => void }) {
  return (
    <div className="written">
      {CATEGORIES.map((cat) => { const cs = x.deck.cards.filter((c) => c.cat === cat); return cs.length > 0 && (
        <section key={cat} aria-label={cat}>
          <h2>{cat}<span>{cs.reduce((n, c) => n + c.n, 0)}</span></h2>
          <div className="rows">{cs.map((c) => <button key={c.id} type="button" className="line-row" onClick={() => onOpen(c.id)}><b>{c.n}</b><span>{c.name}</span><ManaCost cost={x.of.get(c.id)?.manaCost ?? null} /></button>)}</div>
        </section>
      ); })}
    </div>
  );
}

/** Any card by its name; a tap puts it into the deck, and one that is there opens. In the Forge this is the Anvil, with the deck written out under the field. */
export default function DeckAdd() {
  const id = useParams().id!, anvil = useLocation().pathname.endsWith('/anvil'), title = anvil ? 'Anvil' : 'Add cards';
  const [x, setX] = useState<Opened | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [found, setFound] = useState<{ q: string; cards: Card[] | 'error' } | null>(null);
  const [tries, setTries] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const q = useDebounced(text.trim(), 350);
  const load = useCallback(() => decks.open(id).then(setX).catch((e: Error) => setError(e.message)), [id]);
  const field = useCallback((el: HTMLInputElement | null) => passKeyboard(el), []);
  useEffect(() => { void load(); }, [load]);
  const colors = x?.deck.leaders.length ? x.colors.join('') : null, ready = !!x, other = !!x && shelfOf(x.deck) === 'other';
  useEffect(() => {
    if (q.length < 2 || !ready) { setFound(null); return; }
    let alive = true;
    decks.find(q, colors === null ? null : colors.split(''), other).then((cards) => alive && setFound({ q, cards })).catch(() => alive && setFound({ q, cards: 'error' }));
    return () => { alive = false; };
  }, [q, colors, ready, other, tries]);

  if (error) return <Gone to="/magic/collection?of=decks" back="Decks" ico="cards">{error}</Gone>;
  if (!x) return <main className="page"><div className="spinner" /></main>;
  const n = new Map(x.deck.cards.map((c) => [c.id, c.n]));
  const add = (c: Card) => void decks.add(id, c).then(load).then(() => say(`${c.name} added`, () => decks.step(id, c.id, -1).then(load))).catch((e: Error) => say(e.message));

  return (
    <main className="page cards-page deck-add">
      <Light src={faceOf(x)} colors={x.colors} />
      <Link to={anvil ? `/magic/projects/deck/${id}` : `/magic/collection/deck/${id}`} className="back-link">‹ {anvil ? x.deck.name : 'Deck'}</Link>
      <header className="round-head">
        <h1>{title}</h1>
        <p className="small muted" data-roll>{!anvil && `${x.deck.name}, `}{standing(x.count, x.size)}</p>
        <Crown name={title} note={standing(x.count, x.size)} />
      </header>
      <label className="find-box"><i className="ink" data-ico="search" aria-hidden /><input ref={field} className="input" type="search" value={text} placeholder="A card’s name" aria-label="A card’s name" autoCorrect="off" enterKeyHint="search" onChange={(e) => setText(e.target.value)} /></label>
      {q.length > 1 && (!found ? <Wait as="cards" n={6} />
        : found.cards === 'error' ? <Trouble onRetry={() => { setFound(null); setTries((t) => t + 1); }}>The cards aren’t loading right now.</Trouble>
          : !found.cards.length ? <None ico="search">{colors === null ? 'No card by that name' : 'No card by that name in the deck’s colors'}</None>
            : <div className="card-wall found">
              {found.cards.map((c) => <CardTile key={c.id} card={c} badge={n.has(c.id) ? (n.get(c.id)! > 1 ? `${n.get(c.id)} in it` : 'In it') : undefined} kind={n.has(c.id) ? 'keep' : undefined} onClick={() => (n.has(c.id) ? setOpen(c.id) : add(c))} />)}
            </div>)}
      {q.length < 2 && anvil && <Written x={x} onOpen={setOpen} />}
      {open && <DeckCardSheet x={x} id={open} onChanged={load} onClose={() => setOpen(null)} />}
    </main>
  );
}
