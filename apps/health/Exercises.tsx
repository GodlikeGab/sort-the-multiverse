/** Making your own exercise, optionally reading the name and base weight from a photo of the machine's label. */
import { useState } from 'react';
import { Modal } from '../../shared/Modal';
import { put, uid } from '../../shared/db';
import { readLabel, RULES, type Exercise, type Kind } from './data';

const KINDS: Kind[] = ['hypertrophy', 'strength', 'pyramid', 'maxreps'];

export function NewExercise({ initialName = '', onCreated, onClose }: { initialName?: string; onCreated: (e: Exercise) => void; onClose: () => void }) {
  const [name, setName] = useState(initialName);
  const [base, setBase] = useState('');
  const [kind, setKind] = useState<Kind>('hypertrophy');
  const [reading, setReading] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const read = async (file: File | undefined) => {
    if (!file) return;
    setReading(0); setNote(null);
    try {
      const r = await readLabel(file, (p) => setReading(p));
      if (r.name) setName(r.name);
      if (r.baseWeight != null) setBase(String(r.baseWeight));
      setNote(r.name || r.baseWeight != null ? 'Read from the photo. Check and correct before saving.' : 'No text recognised. Type the details instead.');
    } catch {
      setNote('Could not read the photo (the reader needs an internet connection the first time).');
    }
    setReading(null);
  };
  return (
    <Modal onClose={onClose} narrow>
      <div className="stack">
        <h2>New exercise</h2>
        <label className="btn" style={{ alignSelf: 'flex-start' }}>
          📷 Read a machine label
          <input type="file" accept="image/*" capture="environment" hidden onChange={(e) => void read(e.target.files?.[0])} />
        </label>
        {reading != null && <span className="small muted">Reading… {Math.round(reading * 100)}% (the first time also downloads the reader, about 15 MB)</span>}
        {note && <span className="small" style={{ color: 'var(--maybe)' }}>{note}</span>}
        <input className="input" value={name} placeholder="Name" onChange={(e) => setName(e.target.value)} />
        <div className="field">
          <label className="label" htmlFor="n-base">Base weight (lb, optional)</label>
          <input id="n-base" className="input" inputMode="decimal" value={base} onChange={(e) => setBase(e.target.value)} />
        </div>
        <div className="seg wrap">
          {KINDS.map((k) => <button key={k} type="button" className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{RULES[k].label}</button>)}
        </div>
        <button className="btn primary" disabled={!name.trim()} onClick={() => {
          const ex: Exercise = {
            id: uid(), name: name.trim(), kind, increment: 2.5, machines: [], chart: true,
            baseWeight: base.trim() && !Number.isNaN(Number(base)) ? Number(base) : undefined,
          };
          void put('exercises', ex).then(() => onCreated(ex));
        }}>Save exercise</button>
      </div>
    </Modal>
  );
}
