import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Gone, None, Trouble, Wait } from '../../../shared/bits';
import { Crown } from '../../../shared/Crown';
import { useDebounced } from '../../../shared/hooks';
import { say } from '../../../shared/say';
import type { Card } from '../api';
import { CardTile } from '../components/CardModal';
import { Light } from '../components/Deck';
import { Forged } from '../components/Forged';
import { DeckCards } from '../components/DeckCards';
import { DeckCardSheet } from '../components/DeckCardSheet';
import { decks, faceOf, shelfOf, standing, type Opened } from '../decks';
import { passKeyboard } from '../keyboard';

/** Any card by its name; a tap puts it into the deck, and one that is there opens. Until something is typed the deck itself stands under the field. In the Forge this is the Anvil. */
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
      {q.length < 2 && <DeckCards x={x} onOpen={setOpen} />}
      {open && <DeckCardSheet x={x} id={open} onChanged={load} onClose={() => setOpen(null)} />}
      <Forged x={x} />
    </main>
  );
}
