import { useRef, useState } from 'react';
import { Modal } from '../../../shared/Modal';
import { say } from '../../../shared/say';
import { api, type Project } from '../api';
import { LAND_LIGHT, RoundStone } from './TableTop';

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Leads to the plan: how many basic lands, and how many cards that leaves to keep. */
export const LandPlate = ({ p, onOpen }: { p: Project; onOpen: () => void }) => (
  <button type="button" className="land-plate" onClick={onOpen}>
    {p.lands ? <span><b>{p.lands}</b> basic {p.lands === 1 ? 'land' : 'lands'}, <b>{p.room - p.lands}</b> to keep</span> : <span>Basic lands</span>}<i className="go" aria-hidden />
  </button>
);

/**
 * How many basic lands the deck is to have, at any time while sorting: each one takes a place from the
 * cards to keep, and gives it back when it goes. The stone holds the deck as it stands: its commander and
 * the kept cards from the front, the lands from the back, dark what is still to be found.
 */
export function LandPlan({ p, onSaved, onClose }: { p: Project; onSaved: (p: Project) => void; onClose: () => void }) {
  const [n, setN] = useState(p.lands);
  const last = useRef(0);
  const set = (to: number) => {
    const next = Math.max(0, Math.min(p.room, to)), turn = ++last.current;
    setN(next);
    api.setLands(p.id, next).then((r) => { if (turn === last.current) onSaved(r); }, (e: Error) => { say(e.message); if (turn === last.current) setN(p.lands); });
  };
  const kept = p.state?.keep ?? 0, aim = p.room - n, over = kept - aim;
  const own = p.commander?.colorIdentity ?? [];
  return (
    <Modal onClose={onClose} narrow>
      <div className="land-plan">
        <h2>Basic lands</h2>
        <RoundStone at={0} rings={[{ key: 'plan', front: [[100 - p.room, '#fff'], [Math.min(kept, aim), 'var(--accent)']], back: [[n, LAND_LIGHT[own.length === 1 ? own[0] : 'C']]] }]}>
          <b>{aim}</b><small>{aim === 1 ? 'card to keep' : 'cards to keep'}</small>
        </RoundStone>
        <p className="muted mid-line" aria-live="polite">{over > 0 ? `${kept.toLocaleString()} kept, ${over.toLocaleString()} more than that` : `${kept} kept in temper ${p.state?.round ?? 1}`}</p>
        <div className="land in-plan" role="group" aria-label="Basic lands">
          <button type="button" className="pebble less" aria-label="One basic land less" disabled={!n} onClick={() => set(n - 1)} />
          <p><b>{n}</b>{n === 1 ? 'basic land' : 'basic lands'}</p>
          <button type="button" className="pebble more" aria-label="One basic land more" disabled={n >= p.room} onClick={() => set(n + 1)} />
        </div>
        <input type="range" className="slide" min={0} max={p.room} value={n} aria-label="How many basic lands" aria-valuetext={count(n, 'basic land')} onChange={(e) => set(Number(e.target.value))} />
      </div>
    </Modal>
  );
}
