import { useCallback, useEffect, useState } from 'react';
import { api, type Card } from '../api';
import { play } from '../../../shared/sound';
import { CardModal, Modal } from './CardModal';

/**
 * Test hands (December 2026): seven cards off a shuffled deck, made of the kept cards and blank
 * basic lands for the slots left open under 99. It counts nothing but lands and gives no advice.
 */
type Slot = { key: number; card: Card | null }; // null = a basic land

export function TestHand({ projectId, onClose }: { projectId: number; onClose: () => void }) {
  const [deck, setDeck] = useState<Card[] | null>(null);
  const [pile, setPile] = useState<Slot[]>([]);
  const [n, setN] = useState(7);
  const [deal, setDeal] = useState(0);
  const [open, setOpen] = useState<Card | null>(null);
  const shuffle = useCallback((cards: Card[]) => {
    const all: Slot[] = [...cards, ...Array<null>(Math.max(0, 99 - cards.length)).fill(null)].map((card, key) => ({ key, card }));
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    setPile(all); setN(7); setDeal((x) => x + 1);
  }, []);
  useEffect(() => {
    api.deckCards(projectId).then((d) => { const cs = d.cards.filter((c) => c.id !== d.commanderId); setDeck(cs); shuffle(cs); }).catch(() => setDeck([]));
  }, [projectId, shuffle]);
  if (open) return <CardModal card={open} onClose={() => setOpen(null)} />;
  const hand = pile.slice(0, n);
  // A card that is a land on its front face, or a basic.
  const lands = hand.filter((s) => !s.card || /\bLand\b/.test((s.card.typeLine ?? '').split('//')[0])).length;
  return (
    <Modal onClose={onClose}>
      <div className="test-hand">
        <h2>Test hand</h2>
        {!deck ? <div className="spinner" /> : <>
          <div className="hand-cards" key={deal}>
            {hand.map((s, i) => (
              <button key={s.key} type="button" className="hand-card" style={{ animationDelay: `${(i < 7 ? i : 0) * 55}ms` }} disabled={!s.card} aria-label={s.card?.name ?? 'Basic land'} onClick={() => s.card && setOpen(s.card)}>
                {s.card?.images.normal ? <img src={s.card.images.normal} alt="" /> : <span>{s.card?.name ?? 'Basic land'}</span>}
              </button>
            ))}
          </div>
          <p className="mid-line"><strong>{lands}</strong> <span className="muted">land{lands === 1 ? '' : 's'} of {n} cards{n > 7 ? ` · ${n - 7} drawn` : ''}</span></p>
          <div className="row pair">
            <button type="button" className="btn" onClick={() => { play('toggle'); shuffle(deck); }}>New hand</button>
            <button type="button" className="btn primary" disabled={n >= pile.length} onClick={() => { play('tap'); setN(n + 1); }}>Draw a card</button>
          </div>
          <p className="small muted mid-line">{deck.length} kept cards{deck.length < 99 ? ` and ${99 - deck.length} basic lands` : ''}</p>
        </>}
      </div>
    </Modal>
  );
}
