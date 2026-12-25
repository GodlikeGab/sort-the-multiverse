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
const KINDS: [Kind, string][] = [['d20', 'd20'], ['d6', 'd6'], ['2d6', '2 × d6'], ['coin', 'Coin']];
interface Roll { key: number; faces: string[]; total: string | null }
const cast = (k: Kind, key: number): Roll => {
  if (k === 'coin') return { key, faces: [flip()], total: null };
  const n = k === '2d6' ? [roll(6), roll(6)] : [roll(k === 'd20' ? 20 : 6)];
  return { key, faces: n.map(String), total: n.length > 1 ? String(n[0] + n[1]) : null };
};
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
        <h2 className="sr-only">Dice</h2>
        <button type="button" className={`dice ${kind} ${still ? 'still' : ''}`} key={r.key} onClick={() => go(kind)} aria-label="Roll again">
          {r.faces.map((f, i) => (
            <span key={i} className="die">
              {kind === 'd20' && <svg viewBox="0 0 100 100" aria-hidden><path d="M50 3 91 26.500V73.500L50 97 9 73.500V26.500Z" /><path d="M50 3 24 66H76ZM24 66 9 26.500M76 66 91 26.500M24 66 50 97 76 66M9 73.500 24 66M91 73.500 76 66" /></svg>}
              {kind === 'd20' || kind === 'coin' ? <b>{f}</b> : <span className="pips" aria-hidden>{Array.from({ length: 9 }, (_, k) => <i key={k} className={PIPS[f].includes(k) ? 'on' : ''} />)}</span>}
            </span>
          ))}
        </button>
        <p className="dice-said" role="status">{still ? (kind === 'coin' ? r.faces[0] : kind === '2d6' ? `${r.faces.join(' + ')} = ${r.total}` : `You rolled ${r.faces[0]}`) : ' '}</p>
        <div className="seg">{KINDS.map(([k, name]) => <button type="button" key={k} className={k === kind ? 'on' : ''} onClick={() => go(k)}>{name}</button>)}</div>
        <p className="muted small dice-past">{before.length ? `Before: ${before.join(', ')}` : 'Tap the die to roll again'}</p>
      </div>
    </Modal>
  );
}
