import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Modal } from '../components/CardModal';
import { put, remove, uid, useCollection } from '../hub/db';
import { useDebounced } from '../hooks';
import { libImage, library, readLabel, RULES, type Exercise, type Kind, type LibEntry, type Template } from './data';

const KINDS: Kind[] = ['hypertrophy', 'strength', 'pyramid', 'maxreps'];

function ExerciseSheet({ ex, templates, onClose }: { ex: Exercise; templates: Template[]; onClose: () => void }) {
  const [e, setE] = useState(ex);
  const set = (patch: Partial<Exercise>) => { const n = { ...e, ...patch }; setE(n); void put('exercises', n); };
  const inTemplate = (t: Template) => t.exerciseIds.includes(e.id);
  const toggleTemplate = (t: Template) =>
    void put('templates', { ...t, exerciseIds: inTemplate(t) ? t.exerciseIds.filter((x) => x !== e.id) : [...t.exerciseIds, e.id] });
  const n = (v: string) => (v.trim() === '' || Number.isNaN(Number(v)) ? undefined : Number(v));
  return (
    <Modal onClose={onClose} narrow>
      <div className="stack">
        {e.image && <img className="ex-image" src={e.image} alt="" />}
        <input className="input" value={e.name} aria-label="Name" onChange={(x) => set({ name: x.target.value })} />
        {e.description && <p className="small muted" style={{ margin: 0 }}>{e.description}</p>}
        <div className="field">
          <span className="label">Type</span>
          <div className="seg wrap">
            {KINDS.map((k) => <button key={k} type="button" className={e.kind === k ? 'on' : ''} onClick={() => set({ kind: k })}>{RULES[k].label}</button>)}
          </div>
          <span className="hint">{RULES[e.kind].plan}</span>
        </div>
        <div className="pair">
          <div className="field">
            <label className="label" htmlFor="x-inc">Weight step (lb)</label>
            <input id="x-inc" className="input" inputMode="decimal" value={e.increment} onChange={(x) => set({ increment: n(x.target.value) ?? 2.5 })} />
          </div>
          <div className="field">
            <label className="label" htmlFor="x-base">{e.kind === 'maxreps' ? 'Fixed weight (lb)' : 'Base weight (lb)'}</label>
            <input id="x-base" className="input" inputMode="decimal" value={(e.kind === 'maxreps' ? e.target : e.baseWeight) ?? ''}
              onChange={(x) => set(e.kind === 'maxreps' ? { target: n(x.target.value) } : { baseWeight: n(x.target.value) })} />
          </div>
        </div>
        <div className="field">
          <span className="label">Machine tags</span>
          <div className="row">
            {e.machines.map((m) => (
              <button key={m} type="button" className={`chip ${e.defaultMachine === m ? 'on' : ''}`}
                onClick={() => set({ defaultMachine: e.defaultMachine === m ? undefined : m })}>{m}</button>
            ))}
            <button type="button" className="chip" onClick={() => {
              const t = prompt('New machine tag')?.trim();
              if (t && !e.machines.includes(t)) set({ machines: [...e.machines, t] });
            }}>＋ tag</button>
          </div>
          <span className="hint">The highlighted tag is used by default. Progress is tracked separately per tag.</span>
        </div>
        <label className="check"><input type="checkbox" checked={e.chart} onChange={(x) => set({ chart: x.target.checked })} />Show on the Progress page</label>
        <div className="field">
          <span className="label">In workouts</span>
          {templates.map((t) => (
            <label key={t.id} className="check"><input type="checkbox" checked={inTemplate(t)} onChange={() => toggleTemplate(t)} />{t.name}</label>
          ))}
        </div>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <button className="btn danger sm" onClick={() => {
            if (!confirm(`Delete ${e.name}? Logged sets stay in past workouts.`)) return;
            for (const t of templates.filter(inTemplate)) void put('templates', { ...t, exerciseIds: t.exerciseIds.filter((x) => x !== e.id) });
            void remove('exercises', e.id);
            onClose();
          }}>Delete</button>
          <button className="btn primary" onClick={onClose}>Done</button>
        </div>
      </div>
    </Modal>
  );
}

/** A new exercise, optionally pre-filled by reading a photo of the machine's label. */
function NewExercise({ onCreated, onClose }: { onCreated: (e: Exercise) => void; onClose: () => void }) {
  const [name, setName] = useState('');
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

function Library({ onAdd }: { onAdd: (l: LibEntry) => void }) {
  const [all, setAll] = useState<LibEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const dq = useDebounced(q.trim().toLowerCase(), 250);
  const [open, setOpen] = useState<LibEntry | null>(null);
  useEffect(() => { library().then(setAll).catch((e) => setError(e.message)); }, []);
  const hits = useMemo(() => (all && dq ? all.filter((e) => e.name.toLowerCase().includes(dq)).slice(0, 40) : []), [all, dq]);
  return (
    <div className="stack">
      <input className="input" type="search" value={q} placeholder="Search 870+ exercises…" onChange={(e) => setQ(e.target.value)} />
      {error && <p className="error small">{error}</p>}
      {!all && !error && <div className="spinner" style={{ margin: '10px auto' }} />}
      <div className="rounds">
        {hits.map((e) => (
          <button key={e.id} className="round-row lib-row" onClick={() => setOpen(e)}>
            {e.images[0] && <img src={libImage(e.images[0])!} alt="" loading="lazy" />}
            <span><span className="num">{e.name}</span><br /><span className="small muted">{[e.equipment, e.primaryMuscles.join(', ')].filter(Boolean).join(' · ')}</span></span>
          </button>
        ))}
      </div>
      {open && (
        <Modal onClose={() => setOpen(null)} narrow>
          <div className="stack">
            <h2>{open.name}</h2>
            <div className="row">{open.images.slice(0, 2).map((i) => <img key={i} className="ex-image half" src={libImage(i)!} alt="" />)}</div>
            <ol className="small" style={{ margin: 0, paddingLeft: 18 }}>{open.instructions.map((s, i) => <li key={i}>{s}</li>)}</ol>
            <button className="btn primary" onClick={() => { onAdd(open); setOpen(null); }}>Add to my exercises</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export function HealthExercises() {
  const exercises = useCollection<Exercise>('exercises');
  const templates = useCollection<Template>('templates');
  const [open, setOpen] = useState<Exercise | null>(null);
  const [creating, setCreating] = useState(false);
  const [tab, setTab] = useState<'mine' | 'library'>('mine');
  if (!exercises || !templates) return <main className="page"><div className="spinner" /></main>;
  const ordered = [...templates].sort((a, b) => a.order - b.order);
  const inAny = new Set(templates.flatMap((t) => t.exerciseIds));
  const loose = exercises.filter((e) => !inAny.has(e.id));
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const row = (e: Exercise) => (
    <button key={e.id} className="round-row" onClick={() => setOpen(e)}>
      <span className="num">{e.name}</span>
      <span className="small muted">{RULES[e.kind].label}{e.machines.length ? ` · ${e.machines.join(', ')}` : ''}{e.chart ? ' · charted' : ''}</span>
    </button>
  );
  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <Link to="/health" className="back-link">‹ Health</Link>
      <div className="page-head">
        <h1>Exercises</h1>
        <span className="spacer" />
        <button className="btn primary sm" onClick={() => setCreating(true)}>＋ New</button>
      </div>
      <div className="seg" style={{ marginBottom: 14 }}>
        <button className={tab === 'mine' ? 'on' : ''} onClick={() => setTab('mine')}>My exercises</button>
        <button className={tab === 'library' ? 'on' : ''} onClick={() => setTab('library')}>Library</button>
      </div>
      {tab === 'mine' && <>
        {ordered.map((t) => (
          <section key={t.id} className="panel" style={{ marginBottom: 12 }}>
            <h3 style={{ margin: '0 0 6px' }}>{t.name}</h3>
            <div className="rounds">{t.exerciseIds.map((id) => byId.get(id)).filter((e): e is Exercise => !!e).map(row)}</div>
          </section>
        ))}
        {loose.length > 0 && <section className="panel"><h3 style={{ margin: '0 0 6px' }}>Not in a workout</h3><div className="rounds">{loose.map(row)}</div></section>}
      </>}
      {tab === 'library' && (
        <Library onAdd={(l) => {
          const ex: Exercise = {
            id: uid(), name: l.name, kind: 'hypertrophy', increment: 2.5, machines: [], chart: true,
            libraryId: l.id, image: libImage(l.images[0]), description: l.instructions[0],
          };
          void put('exercises', ex).then(() => setOpen(ex));
        }} />
      )}
      {open && <ExerciseSheet ex={exercises.find((e) => e.id === open.id) ?? open} templates={templates} onClose={() => setOpen(null)} />}
      {creating && <NewExercise onClose={() => setCreating(false)} onCreated={(e) => { setCreating(false); setOpen(e); }} />}
    </main>
  );
}
