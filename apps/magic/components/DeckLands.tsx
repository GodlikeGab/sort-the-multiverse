import { type CSSProperties, useRef, useState } from 'react';
import { Modal } from '../../../shared/Modal';
import { say } from '../../../shared/say';
import { decks, isBasic, type Opened } from '../decks';
import { Basin, metalOf } from './Mold';

/** How many basic lands a deck in the Forge has, shared among its colors by what its cards cost. One color more or less is set on the land's own card. */
export function DeckLands({ x, onChanged, onClose }: { x: Opened; onChanged: () => unknown; onClose: () => void }) {
  const { deck } = x, now = deck.cards.filter(isBasic).reduce((a, c) => a + c.n, 0), rest = x.count - now, room = Math.max(0, x.size - rest);
  const [n, setN] = useState(now);
  const timer = useRef(0), line = useRef(Promise.resolve());
  const set = (to: number) => {
    const next = Math.max(0, Math.min(Math.max(room, now), to));
    setN(next);
    window.clearTimeout(timer.current);
    // The slide passes many figures on its way: the one it stays at is the one kept.
    timer.current = window.setTimeout(() => { line.current = line.current.then(() => decks.setLands(deck.id, next)).then(() => void onChanged()).catch((e: Error) => { say(e.message); setN(now); }); }, 220);
  };
  const open = Math.max(0, x.size - rest - n);
  return (
    <Modal onClose={onClose} narrow>
      <div className="land-plan">
        <h2>Basic lands</h2>
        <Basin lit={Math.min(100, rest)} back={Math.min(100, n)} backHue={metalOf(x.colors.length === 1 ? x.colors[0] : 'C')}>
          <b>{open}</b><small>{open === 1 ? 'place left' : 'places left'}</small>
        </Basin>
        <p className="muted mid-line">{rest} other card{rest === 1 ? '' : 's'}</p>
        <div className="land in-plan" role="group" aria-label="Basic lands">
          <button type="button" className="pebble less" aria-label="One basic land less" disabled={!n} onClick={() => set(n - 1)} />
          <p aria-live="polite"><b>{n}</b>{n === 1 ? 'basic land' : 'basic lands'}</p>
          <button type="button" className="pebble more" aria-label="One basic land more" disabled={n >= room} onClick={() => set(n + 1)} />
        </div>
        <input type="range" className="slide" style={{ '--p': n / Math.max(1, room, now) } as CSSProperties} min={0} max={Math.max(room, now)} value={n} aria-label="How many basic lands" aria-valuetext={`${n} basic land${n === 1 ? '' : 's'}`} onChange={(e) => set(Number(e.target.value))} />
        {open > 0 && <button type="button" className="btn wide-btn" onClick={() => set(room)}>Fill every place left</button>}
      </div>
    </Modal>
  );
}
