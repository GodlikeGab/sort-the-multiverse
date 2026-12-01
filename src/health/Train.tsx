import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { put, remove, uid, useCollection, useDoc } from '../hub/db';
import { LineChart } from '../hub/LineChart';
import {
  done, ensureSeeded, history, localDate, RULES, sessionMetric, startingSets, suggest,
  type Entry, type Exercise, type HealthSettings, type Template, type Workout,
} from './data';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** The training phase, editable; also shown on the hub's Health tile. */
export function PhaseBanner() {
  const [s, save] = useDoc<HealthSettings>('healthsettings', { id: 'main', phase: '' });
  if (!s.phase) return null;
  return (
    <button className="phase-banner" onClick={() => {
      const next = prompt('Current training phase', s.phase)?.trim();
      if (next) save({ phase: next });
    }}>
      <span className="label">Training phase</span>
      <strong>{s.phase}</strong>
      <span className="small muted">Tap to change</span>
    </button>
  );
}

export function HealthTrain() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  useEffect(() => { void ensureSeeded().then(() => setReady(true)); }, []);
  const templates = useCollection<Template>('templates');
  const exercises = useCollection<Exercise>('exercises');
  const workouts = useCollection<Workout>('workouts');
  if (!ready || !templates || !exercises || !workouts) return <main className="page"><div className="spinner" /></main>;

  const todayKey = WEEKDAYS[new Date().getDay()];
  const ordered = [...templates].sort((a, b) => a.order - b.order);
  const open = workouts.filter((w) => !w.finishedAt).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const recent = workouts.filter((w) => w.finishedAt).sort((a, b) => b.startedAt.localeCompare(a.startedAt)).slice(0, 8);
  const byId = new Map(exercises.map((e) => [e.id, e]));

  const start = async (t: Template) => {
    const entries: Entry[] = t.exerciseIds.map((id) => byId.get(id)).filter((e): e is Exercise => !!e).map((ex) => {
      const machine = ex.defaultMachine ?? null;
      return { exerciseId: ex.id, machine, sets: startingSets(ex, suggest(ex, workouts, machine)) };
    });
    const w: Workout = { id: uid(), templateId: t.id, name: t.name, startedAt: new Date().toISOString(), finishedAt: null, entries };
    await put('workouts', w);
    navigate(`/health/workout/${w.id}`);
  };

  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <PhaseBanner />
      {open.map((w) => (
        <Link key={w.id} className="panel resume" to={`/health/workout/${w.id}`}>
          <span className="label">In progress</span>
          <strong>{w.name}</strong>
          <span className="small muted">Started {new Date(w.startedAt).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })} · tap to continue</span>
        </Link>
      ))}
      <h2 style={{ margin: '18px 0 10px' }}>Workouts</h2>
      <div className="stack" style={{ gap: 10 }}>
        {ordered.map((t) => {
          const names = t.exerciseIds.map((id) => byId.get(id)?.name).filter(Boolean);
          const isToday = t.day === todayKey;
          return (
            <div key={t.id} className={`panel template ${isToday ? 'today' : ''}`}>
              <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                <div style={{ minWidth: 0 }}>
                  <span className="label">{t.day}{isToday ? ' · today' : ''}</span>
                  <h3 style={{ margin: '2px 0' }}>{t.name}</h3>
                  <span className="small muted">{names.join(' · ')}</span>
                </div>
                <button className={`btn ${isToday ? 'primary' : ''}`} onClick={() => void start(t)}>Start</button>
              </div>
            </div>
          );
        })}
      </div>
      {!ordered.some((t) => t.day === todayKey) && <p className="muted small">No workout planned for today.</p>}
      {recent.length > 0 && <>
        <h2 style={{ margin: '22px 0 8px' }}>Recent</h2>
        <div className="rounds">
          {recent.map((w) => (
            <Link key={w.id} to={`/health/workout/${w.id}`} className="round-row">
              <span className="num">{new Date(w.startedAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
              <span className="small muted">{w.name} · {w.entries.reduce((n, e) => n + e.sets.filter(done).length, 0)} sets</span>
            </Link>
          ))}
        </div>
      </>}
      <p style={{ marginTop: 22 }}><Link className="btn" to="/health/exercises">Exercises, tags and library</Link></p>
    </main>
  );
}

function num(v: string): number | null {
  const n = Number(v.replace(',', '.'));
  return v.trim() === '' || Number.isNaN(n) ? null : n;
}

function EntryCard({ entry, ex, workouts, finished, onChange, onAddTag }: {
  entry: Entry; ex: Exercise; workouts: Workout[]; finished: boolean;
  onChange: (e: Entry) => void; onAddTag: (tag: string) => void;
}) {
  const rule = RULES[ex.kind];
  const s = suggest(ex, workouts, entry.machine);
  const setLabel = (i: number) => {
    if (ex.kind === 'hypertrophy') return i < 2 ? `×${rule.reps}` : 'to failure';
    if (ex.kind === 'strength') return i < 2 ? `×${rule.reps}` : 'to form failure';
    if (ex.kind === 'maxreps') return 'max reps';
    return '';
  };
  const setSet = (i: number, patch: Partial<Entry['sets'][number]>) =>
    onChange({ ...entry, sets: entry.sets.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  return (
    <div className="panel stack entry">
      <div>
        <h3 style={{ margin: 0 }}>{ex.name}</h3>
        <span className="small muted">{rule.label} · {rule.plan}</span>
        {ex.note && <p className="small" style={{ margin: '6px 0 0' }}>{ex.note}</p>}
        {ex.allTimeMax && <p className="small muted" style={{ margin: '4px 0 0' }}>All-time 1RM: {ex.allTimeMax} lb</p>}
      </div>
      <div className="row">
        <span className="label" style={{ marginRight: 2 }}>Machine</span>
        <button type="button" className={`chip ${!entry.machine ? 'on' : ''}`} disabled={finished} onClick={() => onChange({ ...entry, machine: null })}>Standard</button>
        {ex.machines.map((m) => (
          <button key={m} type="button" className={`chip ${entry.machine === m ? 'on' : ''}`} disabled={finished} onClick={() => onChange({ ...entry, machine: m })}>{m}</button>
        ))}
        {!finished && (
          <button type="button" className="chip" onClick={() => {
            const t = prompt('Machine tag, e.g. "upstairs machine"')?.trim();
            if (t) { onAddTag(t); onChange({ ...entry, machine: t }); }
          }}>＋ tag</button>
        )}
      </div>
      {!finished && <div className={`suggest-line ${s.goUp ? 'up' : ''}`}>{s.goUp ? '↑ ' : ''}{s.text}</div>}
      <div className="sets">
        {entry.sets.map((set, i) => (
          <div key={i} className="set-row">
            <span className="set-n">{i + 1}</span>
            <input className="input" inputMode="decimal" aria-label={`Set ${i + 1} weight`} placeholder="lb" disabled={finished}
              value={set.weight ?? ''} onChange={(e) => setSet(i, { weight: num(e.target.value) })} />
            <span className="muted">lb ×</span>
            <input className="input" inputMode="numeric" aria-label={`Set ${i + 1} reps`} placeholder="reps" disabled={finished}
              value={set.reps ?? ''} onChange={(e) => setSet(i, { reps: num(e.target.value) })} />
            <span className="set-hint">{setLabel(i)}</span>
          </div>
        ))}
      </div>
      {!finished && (
        <div className="row">
          <button type="button" className="btn sm" onClick={() => {
            const last = entry.sets[entry.sets.length - 1];
            onChange({ ...entry, sets: [...entry.sets, { weight: last?.weight ?? null, reps: null }] });
          }}>＋ Set</button>
          {entry.sets.length > 1 && (
            <button type="button" className="btn ghost sm" onClick={() => onChange({ ...entry, sets: entry.sets.slice(0, -1) })}>Remove last set</button>
          )}
        </div>
      )}
    </div>
  );
}

export function WorkoutPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const workouts = useCollection<Workout>('workouts');
  const exercises = useCollection<Exercise>('exercises');
  const [w, setW] = useState<Workout | null>(null);
  const timer = useRef(0);

  useEffect(() => {
    if (!w && workouts) setW(workouts.find((x) => x.id === id) ?? null);
  }, [workouts, id, w]);

  if (!workouts || !exercises) return <main className="page"><div className="spinner" /></main>;
  if (!w) return <main className="page"><p>Workout not found.</p><Link to="/health">Back</Link></main>;
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const finished = !!w.finishedAt;
  const others = workouts.filter((x) => x.id !== w.id);

  // Saved shortly after every change, so closing the app keeps the workout.
  const change = (next: Workout) => {
    setW(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void put('workouts', next), 400);
  };
  const addTag = (ex: Exercise, tag: string) => {
    if (!ex.machines.includes(tag)) void put('exercises', { ...ex, machines: [...ex.machines, tag] });
  };

  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <Link to="/health" className="back-link">‹ Health</Link>
      <h1>{w.name}</h1>
      <p className="small muted" style={{ marginTop: 2 }}>
        {new Date(w.startedAt).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
        {finished ? ' · finished' : ' · saved as you go'}
      </p>
      <div className="stack">
        {w.entries.map((e, i) => {
          const ex = byId.get(e.exerciseId);
          if (!ex) return null;
          return (
            <EntryCard key={e.exerciseId + i} entry={e} ex={ex} workouts={others} finished={finished}
              onAddTag={(t) => addTag(ex, t)}
              onChange={(ne) => change({ ...w, entries: w.entries.map((x, j) => (j === i ? ne : x)) })} />
          );
        })}
      </div>
      <div className="row" style={{ marginTop: 16 }}>
        {!finished && (
          <button className="btn primary" onClick={() => {
            window.clearTimeout(timer.current);
            void put('workouts', { ...w, finishedAt: new Date().toISOString() }).then(() => navigate('/health'));
          }}>Finish workout</button>
        )}
        {finished && <button className="btn" onClick={() => change({ ...w, finishedAt: null })}>Edit</button>}
        <button className="btn danger sm" onClick={() => {
          if (confirm('Delete this workout?')) { window.clearTimeout(timer.current); void remove('workouts', w.id).then(() => navigate('/health')); }
        }}>Delete</button>
      </div>
    </main>
  );
}

/** Line charts of each charted exercise: estimated 1RM (Epley) per session, or reps for max-reps lifts. */
export function HealthProgress() {
  const exercises = useCollection<Exercise>('exercises');
  const workouts = useCollection<Workout>('workouts');
  const [machine, setMachine] = useState<Record<string, string | null>>({});
  const charted = useMemo(() => (exercises ?? []).filter((e) => e.chart).sort((a, b) => a.name.localeCompare(b.name)), [exercises]);
  const logged = (ex: Exercise) => (workouts ?? []).some((w) => w.finishedAt && w.entries.some((e) => e.exerciseId === ex.id && e.sets.some(done)));
  if (!exercises || !workouts) return <main className="page"><div className="spinner" /></main>;
  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>Progress</h1></div>
      <p className="small muted" style={{ marginTop: 0 }}>
        One number per session: the best estimated one-rep max (Epley, weight × (1 + reps ÷ 30)), so sets logged any way compare.
        Max-reps lifts chart the reps. Choose which exercises appear under Exercises.
      </p>
      {charted.filter(logged).map((ex) => {
        const all = history(workouts, ex.id, undefined);
        const machines = [...new Set(all.map((h) => h.entry.machine ?? null))];
        const counts = machines.map((m) => [m, all.filter((h) => (h.entry.machine ?? null) === m).length] as const);
        const sel = machine[ex.id] !== undefined ? machine[ex.id] : (counts.sort((a, b) => b[1] - a[1])[0]?.[0] ?? null);
        const pts = all
          .filter((h) => (h.entry.machine ?? null) === sel)
          .map((h) => ({ x: new Date(h.at).getTime(), y: sessionMetric(ex, h.entry) }))
          .filter((p): p is { x: number; y: number } => p.y != null);
        const unit = ex.kind === 'maxreps' ? (y: number) => `${Math.round(y)} reps` : (y: number) => `${Math.round(y)} lb`;
        return (
          <section key={ex.id} className="panel stack" style={{ marginBottom: 14 }}>
            <div>
              <h3 style={{ margin: 0 }}>{ex.name}</h3>
              <span className="small muted">{ex.kind === 'maxreps' ? `Reps at ${ex.target} lb` : 'Estimated 1RM'} per session</span>
            </div>
            {machines.length > 1 && (
              <div className="row">
                {machines.map((m) => (
                  <button key={m ?? 'std'} className={`chip ${sel === m ? 'on' : ''}`} onClick={() => setMachine({ ...machine, [ex.id]: m })}>{m ?? 'Standard'}</button>
                ))}
              </div>
            )}
            {pts.length >= 2
              ? <LineChart points={pts} format={unit} ariaLabel={`${ex.name}: ${pts.map((p) => unit(p.y)).join(', ')}`} />
              : <p className="muted small" style={{ margin: 0 }}>{pts.length ? `One session so far: ${unit(pts[0].y)}.` : 'No sessions logged yet.'}</p>}
          </section>
        );
      })}
      {charted.length === 0 && <p className="muted">No exercises are set to be charted.</p>}
      {charted.some((e) => !logged(e)) && (
        <p className="small muted">Not logged yet: {charted.filter((e) => !logged(e)).map((e) => e.name).join(', ')}.</p>
      )}
    </main>
  );
}

export { localDate };
