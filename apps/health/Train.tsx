import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Modal } from '../../shared/Modal';
import { useDebounced } from '../../shared/hooks';
import { list, put, remove, uid, useCollection, useDoc } from '../../shared/db';
import { LineChart } from '../../shared/LineChart';
import { preserveCurrent } from '../../shared/autosave';
import { NewExercise } from './Exercises';
import { RunProgress } from './Run';
import { defaultBar, PlateIcon, PlatePicker } from './Plates';
import { RUN_DEFAULTS, runStats, type RunSettings } from './runs';
import {
  done, ensureSeeded, RULES, history, libImage, library, localDate, sessionMetric,
  type Entry, type Exercise, type Run, type HealthSettings, type LibEntry, type PhaseKind, type PlanItem, type Template, type Workout,
} from './data';
import { currentPhase, duration, nextFor, phaseLine, phaseOf, phaseWeek, PHASES, planItems, repsText, ruleText, setsFor, statsFor, targetText, topReps } from './plan';

/** The owner's usual week: a reminder only, nothing is tied to a day. */
const USUAL_WEEK = 'Usual week: Mon full body · Tue interval run · Wed mid-week · Thu 30-min run · Fri full body · weekend off';
const fmtDay = (iso: string) => new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

function num(v: string): number | null {
  const n = Number(v.replace(',', '.'));
  return v.trim() === '' || Number.isNaN(n) ? null : n;
}

/** An exercise's picture; with two library frames it alternates between them, like a tiny demonstration. */
function ExerciseImage({ ex, size }: { ex: Exercise; size: 'thumb' | 'big' }) {
  if (!ex.image) return <span className={`ex-pic ${size} blank`}>{ex.name.slice(0, 1)}</span>;
  return (
    <span className={`ex-pic ${size} ${ex.image2 ? 'anim' : ''}`}>
      <img src={ex.image} alt="" loading="lazy" />
      {ex.image2 && <img src={ex.image2} alt="" loading="lazy" />}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Training phase

function PhaseCard() {
  const [s, save] = useDoc<HealthSettings>('healthsettings', { id: 'main', phase: '' });
  const { kind, start } = currentPhase(s);
  const week = phaseWeek(start);
  const set = (k: PhaseKind, st: string | null) => save({ phaseKind: k, phaseStart: st ?? undefined, phase: phaseLine(k, st) });
  return (
    <section className="phase-card">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span className="label">Training phase</span>
        {week && <span className="phase-week">Week {week}</span>}
      </div>
      <div className="phase-choices">
        {PHASES.map((p) => (
          <button key={p.v} type="button" className={kind === p.v ? 'on' : ''} onClick={() => set(p.v, kind === p.v ? start : localDate())}>{p.label}</button>
        ))}
      </div>
      <p className="small muted" style={{ margin: 0 }}>{phaseOf(kind).plan}</p>
      <label className="phase-start">
        <span className="small muted">Started</span>
        <input className="input" type="date" value={start ?? ''} onChange={(e) => set(kind, e.target.value || null)} />
      </label>
    </section>
  );
}

// ---------------------------------------------------------------------------
// The Train screen

export function HealthTrain() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [showAll, setShowAll] = useState(false);
  useEffect(() => { void ensureSeeded().then(() => setReady(true)); }, []);
  const templates = useCollection<Template>('templates');
  const exercises = useCollection<Exercise>('exercises');
  const workouts = useCollection<Workout>('workouts');
  if (!ready || !templates || !exercises || !workouts) return <main className="page"><div className="spinner" /></main>;

  const plans = [...templates].sort((a, b) => a.order - b.order);
  const open = workouts.filter((w) => !w.finishedAt).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const past = workouts.filter((w) => w.finishedAt).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const byId = new Map(exercises.map((e) => [e.id, e]));

  const start = async (t: Template) => {
    const entries: Entry[] = planItems(t, byId).map((item) => {
      const ex = byId.get(item.exerciseId)!;
      const machine = ex.defaultMachine ?? null;
      return { exerciseId: ex.id, machine, sets: setsFor(ex, item, nextFor(ex, item, workouts, machine)) };
    });
    const w: Workout = { id: uid(), templateId: t.id, name: t.name, startedAt: new Date().toISOString(), finishedAt: null, entries };
    await put('workouts', w);
    navigate(`/health/workout/${w.id}`);
  };

  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>Training</h1></div>
      <PhaseCard />

      {open.map((w) => (
        <Link key={w.id} className="panel resume" to={`/health/workout/${w.id}`}>
          <span className="label">In progress</span>
          <strong>{w.name}</strong>
          <span className="small muted">Started {new Date(w.startedAt).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })} · tap to continue</span>
        </Link>
      ))}

      <div className="row" style={{ justifyContent: 'space-between', margin: '18px 0 10px' }}>
        <h2 className="sec-head">My workouts</h2>
        <Link className="btn sm" to="/health/plan/new">＋ New workout</Link>
      </div>
      <div className="stack" style={{ gap: 10 }}>
        {plans.map((t) => {
          const items = planItems(t, byId);
          const lastDone = past.find((w) => w.templateId === t.id);
          return (
            <div key={t.id} className="panel plan-card">
              <Link to={`/health/plan/${t.id}`} className="plan-main">
                <strong>{t.name}</strong>
                <span className="plan-pics">
                  {items.slice(0, 6).map((i) => <ExerciseImage key={i.exerciseId} ex={byId.get(i.exerciseId)!} size="thumb" />)}
                </span>
                <span className="small muted">{items.length} exercise{items.length === 1 ? '' : 's'}{lastDone ? ` · last ${fmtDay(lastDone.startedAt)}` : ''} · tap to edit</span>
              </Link>
              <button className="btn primary" disabled={!items.length} onClick={() => void start(t)}>Start</button>
            </div>
          );
        })}
        {plans.length === 0 && <div className="empty"><p>No workouts yet.</p><Link className="btn" to="/health/plan/new">Create one</Link></div>}
      </div>
      <p className="small muted" style={{ margin: '10px 0 0' }}>{USUAL_WEEK}</p>

      <h2 className="sec-head">History</h2>
      {past.length === 0 && <p className="muted small">Finished workouts show up here.</p>}
      <div className="rounds">
        {(showAll ? past : past.slice(0, 10)).map((w) => {
          const sets = w.entries.reduce((n, e) => n + e.sets.filter(done).length, 0);
          const volume = w.entries.reduce((n, e) => n + e.sets.filter(done).reduce((m, s) => m + s.weight * s.reps, 0), 0);
          return (
            <Link key={w.id} to={`/health/workout/${w.id}`} className="round-row history-row">
              <span className="num">{fmtDay(w.startedAt)}</span>
              <span className="small">{w.name}</span>
              <span className="small muted">{[`${sets} sets`, volume ? `${Math.round(volume).toLocaleString()} lb lifted` : '', duration(w)].filter(Boolean).join(' · ')}</span>
            </Link>
          );
        })}
      </div>
      {!showAll && past.length > 10 && <button className="btn ghost sm" style={{ marginTop: 8 }} onClick={() => setShowAll(true)}>Show all {past.length}</button>}

      <StartOver workouts={workouts} templates={templates} exercises={exercises} />
    </main>
  );
}

/**
 * Deletes every workout plan and every exercise, to build workouts from scratch.
 * Exercises with logged sessions stay, so history and stats are kept; a safety
 * snapshot is taken first, so Data can bring everything back.
 */
function StartOver({ workouts, templates, exercises }: { workouts: Workout[]; templates: Template[]; exercises: Exercise[] }) {
  const [msg, setMsg] = useState<string | null>(null);
  const used = new Set(workouts.flatMap((w) => w.entries.map((e) => e.exerciseId)));
  const gone = exercises.filter((e) => !used.has(e.id));
  if (!templates.length && !gone.length) return msg ? <p className="small muted" style={{ marginTop: 24 }}>{msg}</p> : null;
  return (
    <div style={{ marginTop: 28 }}>
      <button className="btn danger sm" onClick={() => {
        const kept = exercises.length - gone.length;
        if (!confirm(`Delete all ${templates.length} workouts and ${gone.length} exercises?${kept ? ` ${kept} exercise${kept === 1 ? '' : 's'} with logged sessions stay, so your history is kept.` : ''} A copy is kept under Data → snapshots.`)) return;
        void (async () => {
          await preserveCurrent();
          for (const x of templates) await remove('templates', x.id);
          for (const x of gone) await remove('exercises', x.id);
          setMsg('Deleted. Tap New workout to build your own.');
        })();
      }}>Start over: delete all workouts and exercises</button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Exercise sheet: picture, notes, stats

function ExerciseSheet({ ex, workouts, onClose, onDeleted }: { ex: Exercise; workouts: Workout[]; onClose: () => void; onDeleted?: (id: string) => void }) {
  const [note, setNote] = useState(ex.note ?? '');
  const [steps, setSteps] = useState(false);
  const [linking, setLinking] = useState(false);
  const [tag, setTag] = useState('');
  const st = useMemo(() => statsFor(ex, workouts), [ex, workouts]);
  const saveNote = () => { if ((ex.note ?? '') !== note) void put('exercises', { ...ex, note: note.trim() || undefined }); };
  const fmt = (y: number) => (st.unit === 'reps' ? `${Math.round(y)} reps` : `${Math.round(y)} lb`);
  const instructions = ex.instructions?.length ? ex.instructions : ex.description ? [ex.description] : [];
  return (
    <Modal onClose={() => { saveNote(); onClose(); }} narrow>
      <div className="stack">
        <h2 style={{ margin: 0 }}>{ex.name}</h2>
        {ex.image && <ExerciseImage ex={ex} size="big" />}
        {instructions.length > 0 && (
          <div>
            <button className="btn ghost sm" onClick={() => setSteps(!steps)}>{steps ? 'Hide how to' : 'How to do it'}</button>
            {steps && <ol className="small" style={{ margin: '8px 0 0', paddingLeft: 18 }}>{instructions.map((s, i) => <li key={i}>{s}</li>)}</ol>}
          </div>
        )}
        <div className="field">
          <label className="label" htmlFor="ex-note">Notes</label>
          <textarea id="ex-note" className="input" rows={3} value={note} placeholder="Seat height, grip, cues…" onChange={(e) => setNote(e.target.value)} onBlur={saveNote} />
        </div>

        <button className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={() => setLinking(true)}>{ex.image ? 'Change picture' : 'Add a picture and steps from the library'}</button>
        <h3 style={{ margin: '4px 0 0' }}>Progress</h3>
        {st.sessions === 0 ? <p className="muted small" style={{ margin: 0 }}>No sessions logged yet.</p> : (
          <>
            <div className="stat-tiles">
              <div className="stat-tile">
                <span className={`big ${st.change != null && st.change > 0 ? 'up' : ''}`}>{st.change == null ? '–' : `${st.change > 0 ? '+' : ''}${st.change.toFixed(1)}%`}</span>
                <span className="cap">{st.unit === 'reps' ? 'reps, first → latest' : 'est. 1RM, first → latest'}</span>
              </div>
              <div className="stat-tile">
                <span className="big">{st.firstTop != null && st.lastTop != null ? `${st.lastTop - st.firstTop >= 0 ? '+' : ''}${Math.round((st.lastTop - st.firstTop) * 10) / 10}` : '–'}</span>
                <span className="cap">lb on the top set ({st.firstTop} → {st.lastTop})</span>
              </div>
              <div className="stat-tile">
                <span className="big">{st.best ? `${st.best.weight}×${st.best.reps}` : '–'}</span>
                <span className="cap">best set{st.best ? ` · ${fmtDay(st.best.at)}` : ''}</span>
              </div>
              <div className="stat-tile"><span className="big">{st.sessions}</span><span className="cap">sessions</span></div>
            </div>
            {st.points.length >= 2 && <LineChart points={st.points} format={fmt} ariaLabel={`${ex.name}: ${st.points.map((p) => fmt(p.y)).join(', ')}`} />}
            <div className="rounds">
              {st.recent.map((r) => (
                <div key={r.at} className="round-row"><span className="num">{fmtDay(r.at)}</span><span className="small muted">{r.sets.map((s) => `${s.weight}×${s.reps}`).join(', ')}</span></div>
              ))}
            </div>
          </>
        )}
        <div className="field">
          <span className="label">Machines and variations</span>
          <p className="muted small" style={{ margin: 0 }}>Tag the machine or setup (say "Hammer Strength") so its weights are tracked apart.</p>
          <div className="row">
            {ex.machines.map((m) => (
              <button key={m} type="button" className="chip on" aria-label={`Remove ${m}`} onClick={() => void put('exercises', { ...ex, machines: ex.machines.filter((x) => x !== m), defaultMachine: ex.defaultMachine === m ? undefined : ex.defaultMachine })}>{m} ✕</button>
            ))}
          </div>
          <form className="row" style={{ flexWrap: 'nowrap' }} onSubmit={(e) => { e.preventDefault(); const v = tag.trim(); if (v && !ex.machines.includes(v)) void put('exercises', { ...ex, machines: [...ex.machines, v] }); setTag(''); }}>
            <input className="input" value={tag} placeholder="New tag" aria-label="New machine tag" onChange={(e) => setTag(e.target.value)} />
            <button className="btn sm" disabled={!tag.trim()}>Add</button>
          </form>
        </div>
        <div className="field">
          <span className="label">Progression</span>
          <div className="row">
            {(['strength', 'hypertrophy', 'pyramid', 'maxreps'] as const).filter((k) => k === 'strength' || k === 'hypertrophy' || ex.kind === k).map((k) => (
              <button key={k} type="button" className={`chip ${ex.kind === k ? 'on' : ''}`} onClick={() => void put('exercises', { ...ex, kind: k })}>{RULES[k].label}</button>
            ))}
          </div>
          <p className="muted small" style={{ margin: 0 }}>{RULES[ex.kind].plan}</p>
        </div>
        {ex.kind !== 'maxreps' && ex.kind !== 'pyramid' && (
          <div className="field">
            <span className="label">Weight step (the smallest jump on this machine)</span>
            <div className="row">
              {[1, 2.5, 5, 10, 15].map((v) => <button key={v} type="button" className={`chip ${ex.increment === v ? 'on' : ''}`} onClick={() => void put('exercises', { ...ex, increment: v })}>+{v} lb</button>)}
            </div>
          </div>
        )}
        {st.sessions === 0 && (
          <button className="btn danger sm" style={{ alignSelf: 'flex-start' }} onClick={() => {
            if (!confirm(`Delete ${ex.name}? It is also taken out of every workout.`)) return;
            void (async () => {
              for (const x of await list<Template>('templates')) {
                if (!x.exerciseIds.includes(ex.id) && !x.items?.some((i) => i.exerciseId === ex.id)) continue;
                await put('templates', { ...x, exerciseIds: x.exerciseIds.filter((id) => id !== ex.id), items: x.items?.filter((i) => i.exerciseId !== ex.id) });
              }
              await remove('exercises', ex.id);
              onDeleted?.(ex.id);
              onClose();
            })();
          }}>Delete exercise</button>
        )}
        <button className="btn primary" onClick={() => { saveNote(); onClose(); }}>Done</button>
      </div>
      {linking && <ExercisePicker mine={[]} link={ex} onClose={() => setLinking(false)} onPick={() => setLinking(false)} />}
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Picking an exercise: yours first, then the open exercise library

/** With `link`, it instead finds library pictures and how-to steps for one of your exercises. */
function ExercisePicker({ mine, link, onPick, onClose }: { mine: Exercise[]; link?: Exercise; onPick: (ex: Exercise) => void; onClose: () => void }) {
  const [all, setAll] = useState<LibEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState(link?.name ?? '');
  const [own, setOwn] = useState(false);
  const dq = useDebounced(q.trim().toLowerCase(), 200);
  useEffect(() => { library().then(setAll).catch((e) => setError((e as Error).message)); }, []);
  const words = dq.split(/[^a-z0-9]+/).filter((w) => w.length > 1);
  const score = (s: string) => { const l = s.toLowerCase(); return words.filter((w) => l.includes(w)).length; };
  const match = (s: string) => score(s) === words.length;
  const myHits = link ? [] : (dq ? mine.filter((e) => match(e.name)) : mine).slice(0, dq ? 20 : 8);
  const taken = new Set(mine.map((e) => e.libraryId).filter(Boolean));
  // Every word must match; when nothing does, the closest partial matches are shown instead.
  const libHits = (() => {
    if (!all || !words.length) return [];
    const scored = all.filter((e) => !taken.has(e.id))
      .map((e) => ({ e, s: score(`${e.name} ${e.equipment ?? ''} ${e.primaryMuscles.join(' ')}`), n: score(e.name) }))
      .filter((x) => x.s > 0);
    const full = scored.filter((x) => x.s === words.length);
    const pool = full.length ? full : scored.filter((x) => x.s >= Math.max(1, Math.ceil(words.length / 2)));
    return pool.sort((a, b) => b.s - a.s || b.n - a.n || a.e.name.length - b.e.name.length).slice(0, 40).map((x) => x.e);
  })();
  const libFields = (l: LibEntry) => ({ libraryId: l.id, image: libImage(l.images[0]), image2: libImage(l.images[1]), description: l.instructions[0], instructions: l.instructions });
  const fromLib = (l: LibEntry): Exercise => link ? { ...link, ...libFields(l) } : ({
    id: uid(), name: l.name, kind: 'hypertrophy', increment: l.equipment === 'barbell' ? 5 : 2.5, machines: [], chart: true, ...libFields(l),
  });
  return (
    <Modal onClose={onClose} narrow>
      <div className="stack">
        <h2 style={{ margin: 0 }}>{link ? 'Picture from the library' : 'Add an exercise'}</h2>
        {link && <p className="muted small" style={{ margin: 0 }}>Pick the closest match: its pictures and steps are added to {link.name}. Your name, notes and history stay.</p>}
        <input className="input" type="search" autoFocus value={q} placeholder="Search: bench, curl, legs, dumbbell…" onChange={(e) => setQ(e.target.value)} />
        {myHits.length > 0 && <span className="label">Your exercises</span>}
        <div className="rounds">
          {myHits.map((e) => (
            <button key={e.id} className="round-row lib-row" onClick={() => onPick(e)}>
              <ExerciseImage ex={e} size="thumb" />
              <span className="num">{e.name}</span>
            </button>
          ))}
        </div>
        {dq && <span className="label">Exercise library</span>}
        {error && <p className="error small">{error}</p>}
        {dq && !all && !error && <div className="spinner" style={{ margin: '10px auto' }} />}
        <div className="rounds">
          {libHits.map((l) => (
            <button key={l.id} className="round-row lib-row" onClick={() => { const ex = fromLib(l); void put('exercises', ex).then(() => onPick(ex)); }}>
              {l.images[0] ? <img src={libImage(l.images[0])!} alt="" loading="lazy" /> : <span className="ex-pic thumb blank">{l.name.slice(0, 1)}</span>}
              <span><span className="num">{l.name}</span><br /><span className="small muted">{[l.equipment, l.primaryMuscles.join(', ')].filter(Boolean).join(' · ')}</span></span>
            </button>
          ))}
        </div>
        {dq && all && libHits.length === 0 && myHits.length === 0 && <p className="muted small" style={{ margin: 0 }}>Nothing found in the library.</p>}
        {!link && (
          <button className="btn" onClick={() => setOwn(true)}>{q.trim() ? `＋ Create “${q.trim()}” as my own exercise` : '＋ Create my own exercise (or read a machine label)'}</button>
        )}
        {!dq && !link && <p className="muted small" style={{ margin: 0 }}>Search more than 870 exercises with pictures (free-exercise-db), or create your own.</p>}
      </div>
      {own && <NewExercise initialName={q.trim()} onClose={() => setOwn(false)} onCreated={(ex) => { setOwn(false); onPick(ex); }} />}
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Making or editing a workout

export function PlanEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const templates = useCollection<Template>('templates');
  const exercises = useCollection<Exercise>('exercises');
  const workouts = useCollection<Workout>('workouts');
  const [plan, setPlan] = useState<Template | null>(null);
  const [picking, setPicking] = useState(false);
  const [sheet, setSheet] = useState<Exercise | null>(null);
  const isNew = id === 'new';

  useEffect(() => {
    if (plan || !templates || !exercises) return;
    const byId = new Map(exercises.map((e) => [e.id, e]));
    const t = templates.find((x) => x.id === id);
    if (t) setPlan({ ...t, items: planItems(t, byId) });
    else if (isNew) setPlan({ id: uid(), name: '', day: '', order: templates.reduce((m, x) => Math.max(m, x.order + 1), 0), exerciseIds: [], items: [] });
  }, [templates, exercises, id, plan, isNew]);

  if (!templates || !exercises || !workouts) return <main className="page"><div className="spinner" /></main>;
  if (!plan) return <main className="page"><p>Workout not found.</p><Link to="/health">Back</Link></main>;
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const items = plan.items ?? [];

  const update = (patch: Partial<Template>) => {
    const next = { ...plan, ...patch };
    next.exerciseIds = (next.items ?? []).map((i) => i.exerciseId);
    setPlan(next);
    if (!isNew || templates.some((t) => t.id === next.id)) void put('templates', next);
  };
  const setItem = (i: number, patch: Partial<PlanItem>) => update({ items: items.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    update({ items: next });
  };
  const saveNew = () => { void put('templates', { ...plan, name: plan.name.trim() || 'Workout' }).then(() => navigate('/health')); };

  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <Link to="/health" className="back-link">‹ Train</Link>
      <h1 style={{ marginBottom: 12 }}>{isNew ? 'New workout' : 'Edit workout'}</h1>
      <div className="stack">
        <input className="input" value={plan.name} placeholder="Name, e.g. Push day" aria-label="Workout name" onChange={(e) => update({ name: e.target.value })} />

        <div className="stack" style={{ gap: 10 }}>
          {items.map((item, i) => {
            const ex = byId.get(item.exerciseId);
            if (!ex) return null; // a just-added exercise appears once storage has it
            return (
              <div key={item.exerciseId + i} className="panel plan-item">
                <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'center' }}>
                  <button className="plan-item-head" onClick={() => setSheet(ex)}>
                    <ExerciseImage ex={ex} size="thumb" />
                    <span className="game-text"><span className="name">{ex.name}</span><span className="small muted">Tap for notes and stats</span></span>
                  </button>
                  <div className="plan-order">
                    <button className="btn ghost sm" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                    <button className="btn ghost sm" aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)}>↓</button>
                  </div>
                </div>
                {ex.kind !== 'maxreps' && (
                  <div className="plan-target">
                    <label><input className="input" inputMode="numeric" value={item.sets || ''} onChange={(e) => setItem(i, { sets: Math.min(10, num(e.target.value) ?? 0) })} /><span>sets</span></label>
                    <span className="muted">×</span>
                    <label><input className="input" inputMode="numeric" value={item.reps || ''} onChange={(e) => setItem(i, { reps: Math.min(100, num(e.target.value) ?? 0) })} /><span>{ex.kind === 'hypertrophy' ? 'reps from' : 'reps'}</span></label>
                    {ex.kind === 'hypertrophy' && (
                      <label><input className="input" inputMode="numeric" value={item.repsMax ?? ''} onChange={(e) => setItem(i, { repsMax: num(e.target.value) ?? undefined })} /><span>to</span></label>
                    )}
                    <span className="muted">@</span>
                    <label><input className="input" inputMode="decimal" value={item.weight ?? ''} placeholder="auto" onChange={(e) => setItem(i, { weight: num(e.target.value) })} /><span>lb</span></label>
                  </div>
                )}
                <p className="small muted" style={{ margin: 0 }}>{ruleText(ex, item)}</p>
                {ex.note && <p className="small" style={{ margin: 0 }}>📝 {ex.note}</p>}
                <button className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={() => update({ items: items.filter((_, j) => j !== i) })}>Remove</button>
              </div>
            );
          })}
        </div>
        <button className="btn" onClick={() => setPicking(true)}>＋ Add exercise</button>
        <p className="muted small" style={{ margin: 0 }}>
          Leave the weight on auto and the app suggests it from your last session; the first weight you log becomes the starting point. New exercises start at 3 × 8–10 (hypertrophy); a strength lift is 5 × 5 (set the type on the exercise).
        </p>
        <div className="row" style={{ justifyContent: 'space-between', marginTop: 6 }}>
          {!isNew || templates.some((t) => t.id === plan.id)
            ? <button className="btn danger sm" onClick={() => { if (confirm(`Delete ${plan.name || 'this workout'}? Past sessions stay in your history.`)) void remove('templates', plan.id).then(() => navigate('/health')); }}>Delete workout</button>
            : <span />}
          {isNew && !templates.some((t) => t.id === plan.id)
            ? <button className="btn primary" disabled={!items.length} onClick={saveNew}>Save workout</button>
            : <Link className="btn primary" to="/health">Done</Link>}
        </div>
      </div>
      {picking && (
        <ExercisePicker mine={[...exercises].sort((a, b) => a.name.localeCompare(b.name))} onClose={() => setPicking(false)} onPick={(ex) => {
          setPicking(false);
          update({ items: [...items, ex.kind === 'strength' ? { exerciseId: ex.id, sets: 5, reps: 5 } : { exerciseId: ex.id, sets: 3, reps: 8, repsMax: 10 }] });
        }} />
      )}
      {sheet && <ExerciseSheet ex={exercises.find((e) => e.id === sheet.id) ?? sheet} workouts={workouts} onClose={() => setSheet(null)} onDeleted={(id) => update({ items: items.filter((i) => i.exerciseId !== id) })} />}
    </main>
  );
}

// ---------------------------------------------------------------------------
// Logging a workout

function EntryCard({ entry, ex, item, workouts, finished, onChange, onOpen }: {
  entry: Entry; ex: Exercise; item: PlanItem; workouts: Workout[]; finished: boolean;
  onChange: (e: Entry) => void; onOpen: () => void;
}) {
  const n = nextFor(ex, item, workouts, entry.machine);
  const [plates, setPlates] = useState<number | null>(null); // the set whose plates are being picked
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState(ex.note ?? '');
  const saveNote = () => { setNoteOpen(false); if ((ex.note ?? '') !== note.trim()) void put('exercises', { ...ex, note: note.trim() || undefined }); };
  const setSet = (i: number, patch: Partial<Entry['sets'][number]>) =>
    onChange({ ...entry, sets: entry.sets.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  return (
    <div className="panel stack entry">
      <button className="plan-item-head" onClick={onOpen}>
        <ExerciseImage ex={ex} size="thumb" />
        <span className="game-text">
          <span className="name">{ex.name}</span>
          <span className="small muted">Target {targetText(item, ex)} · tap for notes and stats</span>
        </span>
      </button>
      {noteOpen ? (
        <textarea className="input" rows={2} autoFocus value={note} placeholder="Machine, seat, pad, cable height…" aria-label={`Notes for ${ex.name}`}
          onChange={(e) => setNote(e.target.value)} onBlur={saveNote} />
      ) : (
        <button type="button" className="note-line" onClick={() => { setNote(ex.note ?? ''); setNoteOpen(true); }}>
          {ex.note ? <>📝 {ex.note}</> : <span className="muted">＋ Note (machine settings)</span>}
        </button>
      )}
      {ex.machines.length > 0 && (
        <div className="row">
          <button type="button" className={`chip ${!entry.machine ? 'on' : ''}`} disabled={finished} onClick={() => onChange({ ...entry, machine: null })}>Standard</button>
          {ex.machines.map((m) => (
            <button key={m} type="button" className={`chip ${entry.machine === m ? 'on' : ''}`} disabled={finished} onClick={() => onChange({ ...entry, machine: m })}>{m}</button>
          ))}
        </div>
      )}
      {!finished && <div className={`suggest-line ${n.goUp ? 'up' : ''}`}>{n.goUp ? '↑ ' : ''}{n.text}</div>}
      {!finished && (ex.kind === 'strength' || ex.kind === 'hypertrophy') && <p className="small muted" style={{ margin: 0 }}>{ruleText(ex, item)}</p>}
      {!finished && n.drop != null && (
        <button type="button" className="btn ghost sm" style={{ alignSelf: 'flex-start' }}
          onClick={() => onChange({ ...entry, sets: entry.sets.map((x) => (x.reps == null ? { ...x, weight: n.drop! } : x)) })}>
          Stuck at {item.reps}? Optional: drop to {n.drop} lb
        </button>
      )}
      <div className="sets">
        {entry.sets.map((set, i) => (
          <div key={i} className="set-row">
            <span className="set-n">{i + 1}</span>
            <input className="input" inputMode="decimal" aria-label={`Set ${i + 1} weight`} placeholder="lb" disabled={finished}
              value={set.weight ?? ''} onChange={(e) => setSet(i, { weight: num(e.target.value) })} />
            <button type="button" className="plate-open" aria-label={`Pick plates for set ${i + 1}`} disabled={finished} onClick={() => setPlates(i)}><PlateIcon /></button>
            <span className="muted">×</span>
            <input className="input" inputMode="numeric" aria-label={`Set ${i + 1} reps`} disabled={finished}
              placeholder={ex.kind === 'maxreps' ? 'max' : ex.kind === 'strength' && i === entry.sets.length - 1 ? `${item.reps}–${item.reps + 1}` : repsText(item)}
              value={set.reps ?? ''} onChange={(e) => setSet(i, { reps: num(e.target.value) })} />
            <span className="set-hint">{set.reps != null && item.reps > 0 && set.reps >= topReps(ex, item, i, entry.sets.length) ? '✓' : ''}</span>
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
      {plates != null && entry.sets[plates] && (
        <PlatePicker ex={ex} weight={entry.sets[plates].weight} onClose={() => setPlates(null)} onUse={(weight, bar) => {
          setSet(plates, { weight });
          if (bar !== defaultBar(ex)) void put('exercises', { ...ex, bar });
          setPlates(null);
        }} />
      )}
    </div>
  );
}

export function WorkoutPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const workouts = useCollection<Workout>('workouts');
  const exercises = useCollection<Exercise>('exercises');
  const templates = useCollection<Template>('templates');
  const [w, setW] = useState<Workout | null>(null);
  const [sheet, setSheet] = useState<Exercise | null>(null);
  const timer = useRef(0);

  useEffect(() => {
    if (!w && workouts) setW(workouts.find((x) => x.id === id) ?? null);
  }, [workouts, id, w]);

  if (!workouts || !exercises || !templates) return <main className="page"><div className="spinner" /></main>;
  if (!w) return <main className="page"><p>Workout not found.</p><Link to="/health">Back</Link></main>;
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const finished = !!w.finishedAt;
  const others = workouts.filter((x) => x.id !== w.id);
  const t = templates.find((x) => x.id === w.templateId);
  const targets = new Map((t ? planItems(t, byId) : []).map((i) => [i.exerciseId, i]));
  const itemFor = (exId: string, e: Entry): PlanItem => targets.get(exId) ?? { exerciseId: exId, sets: e.sets.length, reps: byId.get(exId)?.kind === 'strength' ? 5 : 8, repsMax: byId.get(exId)?.kind === 'strength' ? undefined : 10 };

  // Saved shortly after every change, so closing the app keeps the workout.
  const change = (next: Workout) => {
    setW(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void put('workouts', next), 400);
  };

  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <Link to="/health" className="back-link">‹ Train</Link>
      <h1>{w.name}</h1>
      <p className="small muted" style={{ marginTop: 2 }}>
        {new Date(w.startedAt).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
        {finished ? ` · finished${duration(w) ? ` in ${duration(w)}` : ''}` : ' · saved as you go'}
      </p>
      <div className="stack">
        {w.entries.map((e, i) => {
          const ex = byId.get(e.exerciseId);
          if (!ex) return null;
          return (
            <EntryCard key={e.exerciseId + i} entry={e} ex={ex} item={itemFor(ex.id, e)} workouts={others} finished={finished}
              onOpen={() => setSheet(ex)}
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
      {sheet && <ExerciseSheet ex={exercises.find((x) => x.id === sheet.id) ?? sheet} workouts={others} onClose={() => setSheet(null)} />}
    </main>
  );
}

// ---------------------------------------------------------------------------
// Progress charts

/** Line charts of each charted exercise: estimated 1RM (Epley) per session, or reps for max-reps lifts. */
export function HealthProgress() {
  const exercises = useCollection<Exercise>('exercises');
  const workouts = useCollection<Workout>('workouts');
  const [machine, setMachine] = useState<Record<string, string | null>>({});
  const [sheet, setSheet] = useState<Exercise | null>(null);
  const runs = useCollection<Run>('runs');
  const [runSettings] = useDoc<RunSettings>('runsettings', RUN_DEFAULTS);
  const runSt = useMemo(() => runStats(runs ?? [], runSettings.targetMin), [runs, runSettings.targetMin]);
  const logged = (ex: Exercise) => (workouts ?? []).some((w) => w.finishedAt && w.entries.some((e) => e.exerciseId === ex.id && e.sets.some(done)));
  const charted = useMemo(() => (exercises ?? []).filter((e) => e.chart).sort((a, b) => a.name.localeCompare(b.name)), [exercises]);
  if (!exercises || !workouts) return <main className="page"><div className="spinner" /></main>;
  const shown = charted.filter(logged);
  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>Progress</h1></div>
      <RunProgress runs={runs ?? []} target={runSettings.targetMin} st={runSt} heading="Running" />
      <p className="small" style={{ margin: '8px 0 0' }}><Link to="/health/run">Run history and run goal ›</Link></p>

      <h2 className="sec-head">Lifting</h2>
      <p className="small muted" style={{ marginTop: 0 }}>
        One number per session: the best estimated one-rep max (weight × (1 + reps ÷ 30)), so sets logged any way compare. Max-reps lifts chart the reps.
      </p>
      {shown.map((ex) => {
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
            <button className="plan-item-head" onClick={() => setSheet(ex)}>
              <ExerciseImage ex={ex} size="thumb" />
              <span className="game-text"><span className="name">{ex.name}</span><span className="small muted">{ex.kind === 'maxreps' ? `Reps at ${ex.target} lb` : 'Estimated 1RM'} per session · tap for details</span></span>
            </button>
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
      {shown.length === 0 && <p className="muted">Charts appear once you have finished a workout.</p>}
      {sheet && <ExerciseSheet ex={exercises.find((x) => x.id === sheet.id) ?? sheet} workouts={workouts} onClose={() => setSheet(null)} />}
    </main>
  );
}

