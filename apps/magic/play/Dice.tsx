import { useEffect, useState } from 'react';
import { tick } from '../../../shared/boot';
import { Modal } from '../../../shared/Modal';
import { play } from '../../../shared/sound';
import { flip, roll } from './game';

/**
 * Dice and a coin (December 2026). The result is drawn first, every side as likely as the next; the
 * tumble on screen only acts it out. A tap on the die rolls the same one again.
 */
type Kind = 'd20' | 'd6' | '2d6' | 'coin';
const KINDS: [Kind, string][] = [['d20', 'd20'], ['d6', 'd6'], ['2d6', 'Two d6'], ['coin', 'Coin']];
interface Roll { key: number; faces: string[]; total: string | null }
const cast = (k: Kind, key: number): Roll => {
  if (k === 'coin') return { key, faces: [flip()], total: null };
  const n = k === '2d6' ? [roll(6), roll(6)] : [roll(k === 'd20' ? 20 : 6)];
  return { key, faces: n.map(String), total: n.length > 1 ? String(n[0] + n[1]) : null };
};
/** The sides of a d20 seen from one of them, each with the light it catches. */
const SIDES: [string, number][] = [
  ['M50 3 24 66H76Z', 0.95], ['M50 3 9 26.500 24 66Z', 0.62], ['M50 3 91 26.500 76 66Z', 0.5], ['M9 26.500V73.500L24 66Z', 0.4],
  ['M91 26.500V73.500L76 66Z', 0.28], ['M24 66H76L50 97Z', 0.34], ['M9 73.500 24 66 50 97Z', 0.24], ['M91 73.500 76 66 50 97Z', 0.16],
];
const PIPS: Record<string, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

export function DiceSheet({ onClose, start = 'd20' }: { onClose: () => void; start?: Kind }) {
  const [kind, setKind] = useState<Kind>(start);
  const [r, setR] = useState<Roll>(() => cast(start, 1));
  const [still, setStill] = useState(false);
  const [past, setPast] = useState<string[]>([]); // the latest first, the one on screen included once it lies still
  useEffect(() => {
    setStill(false);
    const t = window.setTimeout(() => { setStill(true); tick(); play(r.faces[0] === '20' ? 'record' : 'toggle'); setPast((p) => [r.total ?? r.faces[0], ...p].slice(0, 6)); }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 620);
    return () => window.clearTimeout(t);
  }, [r]);
  const go = (k: Kind) => { setKind(k); setR((was) => cast(k, was.key + 1)); };
  const before = past.slice(still ? 1 : 0);
  return (
    <Modal narrow onClose={onClose}>
      <div className="dice-sheet">
        <h2>{kind === 'coin' ? 'Flip a coin' : 'Roll the dice'}</h2>
        <button type="button" className={`dice ${kind} ${still ? 'still' : ''}`} key={r.key} onClick={() => go(kind)} aria-label="Roll again">
          {r.faces.map((f, i) => (
            <span key={i} className="die">
              {kind === 'd20' && <svg viewBox="0 0 100 100" aria-hidden>{SIDES.map(([d, o]) => <path key={d} d={d} fillOpacity={o} />)}</svg>}
              {kind === 'd20' || kind === 'coin' ? <b>{f}</b> : <span className="pips" aria-hidden>{Array.from({ length: 9 }, (_, k) => <i key={k} className={PIPS[f].includes(k) ? 'on' : ''} />)}</span>}
            </span>
          ))}
        </button>
        <p className="dice-said" role="status">{still ? (kind === 'coin' ? r.faces[0] : kind === '2d6' ? `${r.faces.join(' and ')}, that’s ${r.total}` : `You rolled ${r.faces[0]}`) : ' '}</p>
        <div className="seg" role="group" aria-label="What to roll">{KINDS.map(([k, name]) => <button type="button" key={k} className={k === kind ? 'on' : ''} aria-pressed={k === kind} onClick={() => go(k)}>{name}</button>)}</div>
        <p className="muted small dice-past">{before.length ? `Before that: ${before.join(', ')}` : kind === 'coin' ? 'Tap the coin to flip it again' : 'Tap to roll again'}</p>
      </div>
    </Modal>
  );
}
