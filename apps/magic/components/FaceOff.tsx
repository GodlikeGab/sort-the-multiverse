import { useCallback, useEffect, useState } from 'react';
import { play } from '../../../shared/sound';
import { api, type Card } from '../api';
import { CATEGORIES, categoryOf } from '../cards';
import { CardModal, Modal } from './CardModal';

type Pair = [Card, Card];

/** Kept cards in pairs of the same type, drawn evenly at random: nothing but chance puts two together. */
function pairsOf(cards: Card[], type: string | null): Pair[] {
  const mix = <T,>(a: T[]) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  return mix(CATEGORIES.filter((c) => !type || c === type).flatMap((c) => {
    const own = mix(cards.filter((x) => categoryOf(x.typeLine) === c));
    return Array.from({ length: Math.floor(own.length / 2) }, (_, i): Pair => [own[i * 2], own[i * 2 + 1]]);
  }));
}

/**
 * Face-off (December 2026): two kept cards side by side; tap the one that stays and the other is
 * cut, or keep both. For narrowing a finished round. Every cut is an ordinary decision, undoable.
 */
export function FaceOff({ projectId, onChanged, onClose }: { projectId: number; onChanged: () => void; onClose: () => void }) {
  const [cards, setCards] = useState<Card[] | null>(null);
  const [pairs, setPairs] = useState<Pair[]>([]);
  const [type, setType] = useState<string | null>(null);
  const [at, setAt] = useState(0);
  const [past, setPast] = useState<(string | null)[]>([]); // what each pair cut, null = both stayed
  const [won, setWon] = useState<string | null>(null);
  const [look, setLook] = useState<Card | null>(null);
  const [error, setError] = useState(false);
  const deal = useCallback((t: string | null) => {
    api.deckCards(projectId).then((d) => {
      const cs = d.cards.filter((c) => c.id !== d.commanderId);
      setCards(cs); setPairs(pairsOf(cs, t)); setAt(0); setPast([]); setWon(null);
    }).catch(() => setCards([]));
  }, [projectId]);
  useEffect(() => deal(type), [deal, type]);
  const pair = pairs[at];
  const cuts = past.filter(Boolean).length;
  const next = (cut: string | null) => { setPast((p) => [...p, cut]); setAt((n) => n + 1); setWon(null); };
  const choose = async (stays: Card, goes: Card) => {
    if (won) return;
    setWon(stays.id); setError(false);
    play('toggle');
    try {
      await api.swipe(projectId, goes.id, 'cut');
      onChanged();
      window.setTimeout(() => next(goes.id), 420);
    } catch { setWon(null); setError(true); }
  };
  const back = async () => {
    const last = past[past.length - 1];
    if (won || !past.length) return;
    try {
      if (last) { await api.swipe(projectId, last, 'keep'); onChanged(); }
      setPast((p) => p.slice(0, -1)); setAt((n) => n - 1);
    } catch { setError(true); }
  };
  const types = CATEGORIES.filter((c) => (cards ?? []).filter((x) => categoryOf(x.typeLine) === c).length > 1);
  return (
    <>
      <Modal onClose={onClose}>
        <div className="duel">
          <h2>Face-off</h2>
          {types.length > 1 && <div className="chip-scroll no-drag">
            <button type="button" className={`chip ${!type ? 'on' : ''}`} onClick={() => setType(null)}>All</button>
            {types.map((t) => <button key={t} type="button" className={`chip ${type === t ? 'on' : ''}`} onClick={() => setType(t)}>{t}</button>)}
          </div>}
          {!cards ? <div className="spinner" /> : pair ? <>
            <p className="duel-ask"><strong>Which one stays?</strong><span className="small muted">{at + 1} of {pairs.length}</span></p>
            <div className="progress" aria-hidden><span style={{ width: `${(at / pairs.length) * 100}%` }} /></div>
            <div className={`duel-pair ${won ? 'done' : ''}`} key={at}>
              {pair.map((c, i) => (
                <div key={c.id} className={won ? (won === c.id ? 'stays' : 'goes') : ''}>
                  <button type="button" className="duel-card" aria-label={`Keep ${c.name}, cut ${pair[1 - i].name}`} onClick={() => void choose(c, pair[1 - i])}>
                    {c.images.large ?? c.images.normal ? <img src={(c.images.large ?? c.images.normal)!} alt="" /> : <span className="plain-card">{c.name}</span>}
                  </button>
                  <button type="button" className="link-btn small" aria-label={`Read ${c.name}`} onClick={() => setLook(c)}>Read it</button>
                </div>
              ))}
              <b aria-hidden>vs</b>
            </div>
            {error && <p className="error small mid-line">That wasn’t saved. Try again.</p>}
            <div className="row pair">
              <button type="button" className="btn" disabled={!past.length || !!won} onClick={() => void back()}>Undo</button>
              <button type="button" className="btn" disabled={!!won} onClick={() => { play('toggle'); next(null); }}>Keep both</button>
            </div>
          </> : <>
            <div className="duel-end"><strong className="figure">{pairs.length ? cuts : 0}</strong><p className="muted">{pairs.length ? `cut in ${pairs.length} face-off${pairs.length === 1 ? '' : 's'}` : 'pairs. It takes two kept cards of one type.'}</p></div>
            {pairs.length > 0 && <div className="row pair">
              <button type="button" className="btn" onClick={() => void back()}>Undo</button>
              <button type="button" className="btn primary" onClick={() => deal(type)}>New pairs</button>
            </div>}
          </>}
        </div>
      </Modal>
      {look && <CardModal card={look} onClose={() => setLook(null)} />}
    </>
  );
}
