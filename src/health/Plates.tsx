/**
 * Plate picker (owner request, December 2026): instead of typing a weight, tap
 * the plates you put on each side and the bar (or none, for plate-loaded
 * machines); the total is bar + both sides. Pounds, like the rest of lifting.
 */
import { useState, type CSSProperties } from 'react';
import { Modal } from '../components/CardModal';
import type { Exercise } from './data';

/** Plates in a pound gym, heaviest first, with their colours on the black theme. */
export const PLATES: { lb: number; color: string; h: number; w: number }[] = [
  { lb: 45, color: '#2f8cff', h: 100, w: 14 },
  { lb: 35, color: 'var(--maybe)', h: 88, w: 12 },
  { lb: 25, color: 'var(--keep)', h: 76, w: 11 },
  { lb: 10, color: '#f2f2f2', h: 58, w: 9 },
  { lb: 5, color: 'var(--cut)', h: 46, w: 8 },
  { lb: 2.5, color: '#9a9a9a', h: 38, w: 7 },
];
const plate = (lb: number) => PLATES.find((p) => p.lb === lb)!;
export const BARS: { lb: number; label: string }[] = [
  { lb: 45, label: '45' }, { lb: 35, label: '35' }, { lb: 25, label: '25' }, { lb: 15, label: '15' }, { lb: 0, label: 'None' },
];

/** The bar an exercise starts from: the one chosen last time, else none for plate-loaded machines, else an Olympic bar. */
export function defaultBar(ex: Exercise): number {
  if (ex.bar != null) return ex.bar;
  return /plate-loaded|machine|leg press|hack squat/i.test(ex.name) ? 0 : 45;
}

/** Plates for one side that make up `weight` on `bar`, heaviest first (whatever cannot be made is left off). */
function platesFor(weight: number | null, bar: number): number[] {
  if (weight == null || weight <= bar) return [];
  let side = (weight - bar) / 2;
  const out: number[] = [];
  for (const p of PLATES) while (side >= p.lb - 1e-9 && out.length < 20) { out.push(p.lb); side -= p.lb; }
  return out;
}

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export function PlatePicker({ ex, weight, onUse, onClose }: {
  ex: Exercise; weight: number | null; onUse: (weight: number, bar: number) => void; onClose: () => void;
}) {
  const [bar, setBar] = useState(() => defaultBar(ex));
  const [side, setSide] = useState<number[]>(() => platesFor(weight, defaultBar(ex)));
  const perSide = side.reduce((a, b) => a + b, 0);
  const total = bar + perSide * 2;
  // Heaviest plates sit nearest the middle, as on a real bar.
  const loaded = [...side].sort((a, b) => b - a);
  const removeOne = (lb: number) => setSide((cur) => { const i = cur.lastIndexOf(lb); return i >= 0 ? cur.filter((_, j) => j !== i) : cur; });
  const sidePlates = (mirror: boolean) => (
    <div className={`bar-side ${mirror ? 'left' : 'right'}`}>
      {(mirror ? [...loaded].reverse() : loaded).map((lb, i) => {
        const p = plate(lb);
        return (
          <button key={i} type="button" className="bar-plate" aria-label={`Take off a ${lb} lb plate`} onClick={() => removeOne(lb)}
            style={{ height: `${p.h}%`, width: p.w, background: p.color }} />
        );
      })}
    </div>
  );
  return (
    <Modal onClose={onClose} narrow>
      <div className="stack plate-picker">
        <h2 style={{ margin: '0 36px 0 0' }}>Load the bar</h2>
        <p className="small muted" style={{ margin: 0 }}>{ex.name}</p>

        <div className="bar-view" aria-label={`${fmt(total)} lb loaded`}>
          {sidePlates(true)}
          <div className={`bar-middle ${bar ? '' : 'none'}`}><span>{bar ? `${bar} bar` : 'no bar'}</span></div>
          {sidePlates(false)}
        </div>

        <div className="plate-total">
          <strong>{fmt(total)}</strong><span>lb</span>
        </div>
        <p className="small muted plate-sum">
          {side.length ? `${bar ? `${bar} bar + ` : ''}2 × (${loaded.map(fmt).join(' + ')})` : 'Tap a plate to put one on each side.'}
        </p>

        <div className="plate-buttons">
          {PLATES.map((p) => (
            <button key={p.lb} type="button" className="plate-btn" style={{ '--plate': p.color } as CSSProperties}
              aria-label={`Add a ${p.lb} lb plate on each side`} onClick={() => setSide((cur) => [...cur, p.lb])}>
              <span>{fmt(p.lb)}</span>
            </button>
          ))}
        </div>

        <div className="field">
          <span className="label">Bar</span>
          <div className="row" style={{ gap: 6 }}>
            {BARS.map((b) => (
              <button key={b.lb} type="button" className={`chip ${bar === b.lb ? 'on' : ''}`} onClick={() => setBar(b.lb)}>{b.label}</button>
            ))}
          </div>
        </div>

        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="btn ghost sm" disabled={!side.length} onClick={() => setSide((cur) => cur.slice(0, -1))}>Undo</button>
          <button type="button" className="btn ghost sm" disabled={!side.length} onClick={() => setSide([])}>Clear</button>
          <span className="spacer" style={{ flex: 1 }} />
          <button type="button" className="btn primary" disabled={total <= 0} onClick={() => onUse(total, bar)}>Use {fmt(total)} lb</button>
        </div>
      </div>
    </Modal>
  );
}

/** The small plate icon on each set row that opens the picker. */
export function PlateIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.7" />
      <circle cx="12" cy="12" r="1.8" fill="currentColor" />
    </svg>
  );
}
