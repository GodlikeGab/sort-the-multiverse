import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Modal } from '../components/CardModal';
import { get, put, remove, uid, useCollection, useDoc } from '../hub/db';
import { LineChart } from '../hub/LineChart';
import { clock, localDate, MIN_SCORE_M, pace, riegel5k, type Run } from './data';
import { chartPoints, distAt, fmtMi, manualRun, miles, RUN_DEFAULTS, runStats, splits, TARGETS, type ChartKind, type RunSettings, type RunStats } from './runs';

/**
 * GPS run tracking. Web apps cannot track in the background: when the screen
 * locks or another app comes to the front, the phone pauses this page and its
 * GPS. So the screen is kept awake while running (Wake Lock), the time always
 * comes from the clock (it stays right even through a pause), and if fixes stop
 * for a while, the distance between the last fix before and the first fix after
 * is counted in a straight line (an underestimate on a winding route). The run
 * is saved every few seconds, so even if the phone closes the app, reopening it
 * picks the run up again. The distance at every full minute is kept (`trace`),
 * so the distance at the goal time and mile splits are known afterwards.
 */
interface Active {
  id: 'active'; startedAt: number; distanceM: number; last: { lat: number; lon: number; t: number } | null; gaps: number; accuracy: number | null;
  trace?: number[]; targetS?: number; reached?: boolean;
}

const MAX_ACCURACY_M = 30; // fixes less precise than this are ignored
const MAX_SPEED = 7.5; // m/s; faster jumps are GPS errors
const GAP_S = 20; // no fix for this long counts as a gap

let active: Active | null = null;
let watch: number | null = null;
let lock: { release: () => Promise<void> } | null = null;
let error: string | null = null;
let version = 0;
let audio: AudioContext | null = null;
const subs = new Set<() => void>();
const emit = () => { version++; subs.forEach((s) => s()); };

function haversine(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

async function keepAwake() {
  try { lock = await (navigator as any).wakeLock?.request('screen'); } catch { lock = null; }
}

/** Three short beeps when the goal time is reached (sound needs the tap on Start to be allowed). */
function beep() {
  const ctx = audio;
  if (!ctx) return;
  void ctx.resume();
  [0, 0.35, 0.7].forEach((t) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const at = ctx.currentTime + t;
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.5, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.25);
    o.connect(g).connect(ctx.destination);
    o.start(at);
    o.stop(at + 0.3);
  });
  navigator.vibrate?.(400);
}

/** Records the distance at each full minute (spread evenly over minutes missed during a pause) and checks the goal time. */
function sample() {
  const a = active;
  if (!a) return;
  const elapsed = (Date.now() - a.startedAt) / 1000;
  const tr = (a.trace ??= []);
  const missing = Math.floor(elapsed / 60) - tr.length;
  const prev = tr.length ? tr[tr.length - 1] : 0;
  for (let i = 1; i <= missing; i++) tr.push(Math.round(prev + ((a.distanceM - prev) * i) / missing));
  if (a.targetS && !a.reached && elapsed >= a.targetS) {
    a.reached = true;
    beep();
    emit();
  }
}

function onFix(p: GeolocationPosition) {
  if (!active) return;
  const fix = { lat: p.coords.latitude, lon: p.coords.longitude, t: p.timestamp };
  active.accuracy = p.coords.accuracy;
  error = null;
  if (p.coords.accuracy > MAX_ACCURACY_M) return emit();
  if (!active.last) {
    active.last = fix;
    return emit();
  }
  const d = haversine(active.last, fix);
  const dt = (fix.t - active.last.t) / 1000;
  if (dt <= 0) return;
  if (d / dt > MAX_SPEED) return emit(); // a jump: keep the previous position
  if (d < 4 && dt < GAP_S) return emit(); // standing still or jitter: wait for real movement
  if (dt >= GAP_S) active.gaps++;
  active.distanceM += d;
  active.last = fix;
  emit();
}

function listen() {
  if (watch != null || !navigator.geolocation) return;
  watch = navigator.geolocation.watchPosition(onFix, (e) => {
    error = e.code === e.PERMISSION_DENIED ? 'Location access is off for this app. Allow it in the phone settings.' : 'Waiting for GPS…';
    emit();
  }, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
}

let saver = 0;
let ticker = 0;
function startTimers() {
  saver = window.setInterval(() => active && void put('cache:run', active), 5000);
  ticker = window.setInterval(sample, 1000);
}

export async function startRun(targetMin: number | null) {
  if (active) return;
  if (!navigator.geolocation) { error = 'This browser has no GPS access.'; emit(); return; }
  try { audio ??= new AudioContext(); void audio.resume(); } catch { audio = null; }
  active = { id: 'active', startedAt: Date.now(), distanceM: 0, last: null, gaps: 0, accuracy: null, trace: [], targetS: targetMin ? targetMin * 60 : undefined };
  listen();
  await keepAwake();
  startTimers();
  void put('cache:run', active);
  emit();
}

export async function stopRun(): Promise<Run | null> {
  if (!active) return null;
  sample();
  const a = active;
  active = null;
  if (watch != null) navigator.geolocation.clearWatch(watch);
  watch = null;
  window.clearInterval(saver);
  window.clearInterval(ticker);
  void lock?.release().catch(() => {});
  lock = null;
  await remove('cache:run', 'active');
  emit();
  const durationS = Math.round((Date.now() - a.startedAt) / 1000);
  if (a.distanceM < 50) return null; // too short to keep
  const run: Run = { id: uid(), startedAt: new Date(a.startedAt).toISOString(), durationS, distanceM: Math.round(a.distanceM), gaps: a.gaps, trace: a.trace };
  await put('runs', run);
  return run;
}

/** Picks up a run that was in progress when the app was closed. */
export async function resumeRun() {
  if (active) return;
  const saved = await get<Active>('cache:run', 'active');
  if (!saved) return;
  active = { ...saved, id: 'active' };
  listen();
  await keepAwake();
  startTimers();
  emit();
}

document.addEventListener('visibilitychange', () => {
  if (!active) return;
  if (document.visibilityState === 'visible') { void keepAwake(); sample(); } else void put('cache:run', active);
});

function useTracker() {
  useSyncExternalStore((s) => { subs.add(s); return () => subs.delete(s); }, () => version);
  return { active, error };
}

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const pct = (n: number | null) => (n == null ? '–' : `${n > 0 ? '+' : ''}${n.toFixed(1)}%`);

// ---------------------------------------------------------------------------

export function HealthRun() {
  const { active: a, error: err } = useTracker();
  const runs = useCollection<Run>('runs');
  const [settings, saveSettings] = useDoc<RunSettings>('runsettings', RUN_DEFAULTS);
  const [, tick] = useState(0);
  const [last, setLast] = useState<Run | null>(null);
  const [open, setOpen] = useState<Run | null>(null);
  const [adding, setAdding] = useState(false);
  const [showAll, setShowAll] = useState(false);
  useEffect(() => { void resumeRun(); }, []);
  useEffect(() => {
    if (!a) return;
    const t = window.setInterval(() => tick((n) => n + 1), 1000);
    return () => window.clearInterval(t);
  }, [a]);

  const target = settings.targetMin;
  const all = runs ?? [];
  const st = useMemo(() => runStats(all, target), [all, target]);
  const sorted = all.slice().sort((x, y) => y.startedAt.localeCompare(x.startedAt));

  const elapsed = a ? (Date.now() - a.startedAt) / 1000 : 0;
  const p = a ? pace(elapsed, a.distanceM) : null;
  const goalS = a?.targetS ?? target * 60;
  const projected = a && elapsed >= 60 && elapsed < goalS ? (a.distanceM / elapsed) * goalS : null;
  const atGoal = a?.reached ? (a.trace?.[Math.round(goalS / 60) - 1] ?? a.distanceM) : null;


  return (
    <main className="page" style={{ maxWidth: 760 }}>
      {!a && <div className="page-head"><h1>Run</h1></div>}
      {!a && (
        <section className="phase-card">
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span className="label">Run goal</span>
            {st.best && <span className="phase-week">Best {fmtMi(st.best.m)}</span>}
          </div>
          <div className="phase-choices four">
            {TARGETS.map((m) => <button key={m} type="button" className={target === m ? 'on' : ''} onClick={() => saveSettings({ targetMin: m })}>{m} min</button>)}
          </div>
          <p className="small muted" style={{ margin: 0 }}>
            Run for {target} minutes and go a little further each time. The phone beeps at {target}:00; keep going or stop.
          </p>
        </section>
      )}

      <div className="run-box">
        <div className="run-stats">
          <div><span className="big">{clock(elapsed)}</span><span className="cap">time</span></div>
          <div><span className="big">{a ? miles(a.distanceM).toFixed(2) : '0.00'}</span><span className="cap">miles{a ? ` · ${(a.distanceM / 1000).toFixed(2)} km` : ''}</span></div>
          <div><span className="big">{p?.mi ?? '–:–'}</span><span className="cap">pace / mi{p ? ` · ${p.km} / km` : ''}</span></div>
        </div>
        {a && a.targetS && (
          <div className="run-goal">
            <div className="run-goal-bar"><span style={{ width: `${Math.min(100, (elapsed / a.targetS) * 100)}%` }} className={a.reached ? 'done' : ''} /></div>
            {!a.reached && <span className="small">
              {clock(Math.max(0, a.targetS - elapsed))} to go
              {projected != null && <> · on pace for <strong>{fmtMi(projected)}</strong></>}
              {st.best && <span className="muted"> · best {fmtMi(st.best.m)}</span>}
            </span>}
            {a.reached && atGoal != null && <span className={`small ${st.best && atGoal > st.best.m ? 'run-best' : ''}`}>
              {a.targetS / 60}:00 reached: <strong>{fmtMi(atGoal)}</strong>
              {st.best ? (atGoal > st.best.m ? ' · new best!' : ` · best ${fmtMi(st.best.m)}`) : ''}
            </span>}
          </div>
        )}
        <button className={`run-btn ${a ? 'stop' : ''}`} onClick={async () => {
          if (a) setLast(await stopRun());
          else { setLast(null); await startRun(target); }
        }}>{a ? 'Stop' : 'Start'}</button>
        {a && <span className="small muted">{err ?? (a.accuracy != null ? `GPS accuracy ±${Math.round(a.accuracy)} m` : 'Waiting for GPS…')} · keep the screen on</span>}
        {!a && last && <button className="btn ghost sm" onClick={() => setOpen(last)}>Saved: {fmtMi(last.distanceM)} in {clock(last.durationS)} · details</button>}
        {!a && !last && err && <span className="small error">{err}</span>}
      </div>
      <p className="small muted">
        Keep the app open with the screen on while you run: phones pause web apps (and their GPS) when the screen locks.
        If that happens, the time stays right and the distance is bridged in a straight line.
      </p>

      <RunProgress runs={all} target={target} st={st} />

      <div className="row" style={{ justifyContent: 'space-between', margin: '22px 0 8px' }}>
        <h2 className="sec-head">History</h2>
        <button className="btn sm" onClick={() => setAdding(true)}>＋ Add a run</button>
      </div>
      {sorted.length === 0 && <p className="muted small">Finished runs show up here. Treadmill run? Add it by hand.</p>}
      <div className="rounds">
        {(showAll ? sorted : sorted.slice(0, 15)).map((r) => {
          const g = distAt(r, target);
          const best = st.best?.run.id === r.id;
          return (
            <button key={r.id} className="round-row history-row lib-row" onClick={() => setOpen(r)}>
              <span className="num">{fmtDate(r.startedAt)}{best && <span className="run-best"> · best</span>}</span>
              <span className="small">{fmtMi(r.distanceM)} · {clock(r.durationS)} · {pace(r.durationS, r.distanceM)?.mi ?? '–'}/mi</span>
              <span className="small muted">{[g ? `${g.exact ? '' : '≈'}${fmtMi(g.m)} in ${target} min` : '', r.manual ? 'added by hand' : '', r.note ?? ''].filter(Boolean).join(' · ')}</span>
            </button>
          );
        })}
      </div>
      {!showAll && sorted.length > 15 && <button className="btn ghost sm" style={{ marginTop: 8 }} onClick={() => setShowAll(true)}>Show all {sorted.length}</button>}

      {open && <RunSheet run={all.find((r) => r.id === open.id) ?? open} target={target} best={st.best?.m ?? null} onClose={() => setOpen(null)} />}
      {adding && <AddRun target={target} onClose={() => setAdding(false)} />}
    </main>
  );
}

/** Run progress: best distance in the goal time, its change, weekly and total miles, and a chart. Also shown on the Progress tab. */
export function RunProgress({ runs, target, st, heading = 'Progress' }: { runs: Run[]; target: number; st: RunStats; heading?: string }) {
  const [chart, setChart] = useState<ChartKind>('goal');
  const charts: { v: ChartKind; label: string; title: string; format: (y: number) => string; invert?: boolean }[] = [
    { v: 'goal', label: `${target} min`, title: `Distance in ${target} minutes`, format: (y) => `${y.toFixed(2)} mi` },
    { v: 'distance', label: 'Distance', title: 'Distance per run', format: (y) => `${y.toFixed(2)} mi` },
    { v: 'pace', label: 'Pace', title: 'Average pace per mile (higher is faster)', format: (y) => `${clock(y)}/mi`, invert: true },
    { v: 'fivek', label: '5K eq.', title: '5K-equivalent time (Riegel), so any distance compares', format: (y) => clock(y), invert: true },
  ];
  const c = charts.find((x) => x.v === chart)!;
  const pts = chartPoints(runs, chart, target);
  return (
    <>
      <h2 className="sec-head">{heading}</h2>
      {runs.length === 0 && <p className="muted small" style={{ margin: 0 }}>Your best distance in {target} minutes, weekly miles and charts appear after your first run.</p>}
      {runs.length > 0 && <div className="stat-tiles">
        <div className="stat-tile"><span className="big">{st.best ? miles(st.best.m).toFixed(2) : '–'}</span><span className="cap">best mi in {target} min</span></div>
        <div className="stat-tile"><span className={`big ${st.change != null && st.change > 0 ? 'up' : ''}`}>{pct(st.change)}</span><span className="cap">{target} min distance, first → latest</span></div>
        <div className="stat-tile"><span className="big">{miles(st.thisWeek).toFixed(1)}</span><span className="cap">mi this week · last week {miles(st.lastWeek).toFixed(1)}</span></div>
        <div className="stat-tile"><span className="big">{miles(st.total).toFixed(1)}</span><span className="cap">mi in {st.count} run{st.count === 1 ? '' : 's'}</span></div>
      </div>}
      {runs.length > 0 && <section className="panel stack" style={{ marginTop: 12 }}>
        <div className="row">
          {charts.map((x) => <button key={x.v} type="button" className={`chip ${chart === x.v ? 'on' : ''}`} onClick={() => setChart(x.v)}>{x.label}</button>)}
        </div>
        <span className="small muted">{c.title}</span>
        {pts.length >= 2
          ? <LineChart points={pts} format={c.format} invert={c.invert} ariaLabel={`${c.title}: ${pts.map((q) => c.format(q.y)).join(', ')}`} />
          : <p className="muted small" style={{ margin: 0 }}>{chart === 'goal' ? `The chart starts after two runs of about ${target} minutes or more.` : 'The chart starts after two runs.'}</p>}
      </section>}
    </>
  );
}

function RunSheet({ run, target, best, onClose }: { run: Run; target: number; best: number | null; onClose: () => void }) {
  const [note, setNote] = useState(run.note ?? '');
  const save = () => { if ((run.note ?? '') !== note) void put('runs', { ...run, note: note.trim() || undefined }); };
  const close = () => { save(); onClose(); };
  const g = distAt(run, target);
  const sp = splits(run);
  const p = pace(run.durationS, run.distanceM);
  return (
    <Modal onClose={close} narrow>
      <div className="stack">
        <div>
          <h2 style={{ margin: 0 }}>{fmtMi(run.distanceM)}</h2>
          <span className="small muted">
            {new Date(run.startedAt).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
            {run.manual ? ' · added by hand' : ` · ${new Date(run.startedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`}
          </span>
        </div>
        <div className="stat-tiles">
          <div className="stat-tile"><span className="big">{clock(run.durationS)}</span><span className="cap">time</span></div>
          <div className="stat-tile"><span className="big">{p?.mi ?? '–'}</span><span className="cap">pace / mi{p ? ` · ${p.km} / km` : ''}</span></div>
          <div className="stat-tile">
            <span className="big">{g ? `${g.exact ? '' : '≈'}${miles(g.m).toFixed(2)}` : '–'}</span>
            <span className="cap">mi in {target} min{g && best ? (g.m >= best ? ' · best' : ` · best ${miles(best).toFixed(2)}`) : ''}</span>
          </div>
          <div className="stat-tile"><span className="big">{run.distanceM >= MIN_SCORE_M ? clock(riegel5k(run.durationS, run.distanceM)) : '–'}</span><span className="cap">5K equivalent</span></div>
        </div>
        {sp.length > 0 && (
          <div>
            <span className="label">Mile splits</span>
            <div className="rounds">
              {sp.map((s, i) => <div key={i} className="round-row"><span className="num">Mile {i + 1}</span><span className="small">{clock(s)}</span></div>)}
            </div>
          </div>
        )}
        {run.gaps > 0 && <p className="small muted" style={{ margin: 0 }}>{run.gaps} GPS gap{run.gaps === 1 ? '' : 's'} (the phone paused the app); those stretches were counted in a straight line.</p>}
        <div className="field">
          <label className="label" htmlFor="run-note">Notes</label>
          <textarea id="run-note" className="input" rows={3} value={note} placeholder="How it felt, route, weather…" onChange={(e) => setNote(e.target.value)} onBlur={save} />
        </div>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <button className="btn danger sm" onClick={() => { if (confirm('Delete this run?')) void remove('runs', run.id).then(onClose); }}>Delete run</button>
          <button className="btn primary" onClick={close}>Done</button>
        </div>
      </div>
    </Modal>
  );
}

function AddRun({ target, onClose }: { target: number; onClose: () => void }) {
  const [date, setDate] = useState(localDate());
  const [min, setMin] = useState(String(target));
  const [mi, setMi] = useState('');
  const n = (v: string) => Number(v.replace(',', '.'));
  const ok = n(min) > 0 && n(mi) > 0;
  return (
    <Modal onClose={onClose} narrow>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); if (ok) void put('runs', manualRun(date, n(min), n(mi), uid())).then(onClose); }}>
        <h2 style={{ margin: 0 }}>Add a run</h2>
        <p className="muted small" style={{ margin: 0 }}>For a treadmill run or one without the phone.</p>
        <div className="field"><label className="label" htmlFor="ar-date">Date</label><input id="ar-date" className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div className="pair">
          <div className="field"><label className="label" htmlFor="ar-min">Minutes</label><input id="ar-min" className="input" inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value)} /></div>
          <div className="field"><label className="label" htmlFor="ar-mi">Miles</label><input id="ar-mi" className="input" inputMode="decimal" value={mi} placeholder="3.1" onChange={(e) => setMi(e.target.value)} /></div>
        </div>
        <button className="btn primary" disabled={!ok}>Save run</button>
      </form>
    </Modal>
  );
}
