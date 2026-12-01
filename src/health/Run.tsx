import { useEffect, useState, useSyncExternalStore } from 'react';
import { get, put, remove, uid, useCollection } from '../hub/db';
import { LineChart } from '../hub/LineChart';
import { clock, MIN_SCORE_M, pace, riegel5k, type Run } from './data';

/**
 * GPS run tracking. Web apps cannot track in the background: when the screen
 * locks or another app comes to the front, the phone pauses this page and its
 * GPS. So the screen is kept awake while running (Wake Lock), the time always
 * comes from the clock (it stays right even through a pause), and if fixes stop
 * for a while, the distance between the last fix before and the first fix after
 * is counted in a straight line (an underestimate on a winding route). The run
 * is saved every few seconds, so even if the phone closes the app, reopening it
 * picks the run up again.
 */
interface Active { id: 'active'; startedAt: number; distanceM: number; last: { lat: number; lon: number; t: number } | null; gaps: number; accuracy: number | null }

const MAX_ACCURACY_M = 30; // fixes less precise than this are ignored
const MAX_SPEED = 7.5; // m/s; faster jumps are GPS errors
const GAP_S = 20; // no fix for this long counts as a gap

let active: Active | null = null;
let watch: number | null = null;
let lock: { release: () => Promise<void> } | null = null;
let error: string | null = null;
let version = 0;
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
export async function startRun() {
  if (active) return;
  if (!navigator.geolocation) { error = 'This browser has no GPS access.'; emit(); return; }
  active = { id: 'active', startedAt: Date.now(), distanceM: 0, last: null, gaps: 0, accuracy: null };
  listen();
  await keepAwake();
  saver = window.setInterval(() => active && void put('cache:run', active), 5000);
  void put('cache:run', active);
  emit();
}

export async function stopRun(): Promise<Run | null> {
  if (!active) return null;
  const a = active;
  active = null;
  if (watch != null) navigator.geolocation.clearWatch(watch);
  watch = null;
  window.clearInterval(saver);
  void lock?.release().catch(() => {});
  lock = null;
  await remove('cache:run', 'active');
  emit();
  const durationS = Math.round((Date.now() - a.startedAt) / 1000);
  if (a.distanceM < 50) return null; // too short to keep
  const run: Run = { id: uid(), startedAt: new Date(a.startedAt).toISOString(), durationS, distanceM: Math.round(a.distanceM), gaps: a.gaps };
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
  saver = window.setInterval(() => active && void put('cache:run', active), 5000);
  emit();
}

document.addEventListener('visibilitychange', () => {
  if (!active) return;
  if (document.visibilityState === 'visible') void keepAwake();
  else void put('cache:run', active);
});

function useTracker() {
  useSyncExternalStore((s) => { subs.add(s); return () => subs.delete(s); }, () => version);
  return { active, error };
}

const miles = (m: number) => m / 1609.344;

export function HealthRun() {
  const { active: a, error: err } = useTracker();
  const runs = useCollection<Run>('runs');
  const [, tick] = useState(0);
  const [last, setLast] = useState<Run | null>(null);
  useEffect(() => { void resumeRun(); }, []);
  useEffect(() => {
    if (!a) return;
    const t = window.setInterval(() => tick((n) => n + 1), 1000);
    return () => window.clearInterval(t);
  }, [a]);

  const elapsed = a ? (Date.now() - a.startedAt) / 1000 : 0;
  const p = a ? pace(elapsed, a.distanceM) : null;
  const sorted = (runs ?? []).slice().sort((x, y) => y.startedAt.localeCompare(x.startedAt));
  const scored = sorted.filter((r) => r.distanceM >= MIN_SCORE_M).slice().reverse();

  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <div className="run-box">
        <div className="run-stats">
          <div><span className="big">{clock(elapsed)}</span><span className="cap">time</span></div>
          <div><span className="big">{a ? miles(a.distanceM).toFixed(2) : '0.00'}</span><span className="cap">miles{a ? ` · ${(a.distanceM / 1000).toFixed(2)} km` : ''}</span></div>
          <div><span className="big">{p?.mi ?? '–:–'}</span><span className="cap">pace / mi{p ? ` · ${p.km} / km` : ''}</span></div>
        </div>
        <button className={`run-btn ${a ? 'stop' : ''}`} onClick={async () => {
          if (a) setLast(await stopRun());
          else { setLast(null); await startRun(); }
        }}>{a ? 'Stop' : 'Start'}</button>
        {a && <span className="small muted">{err ?? (a.accuracy != null ? `GPS accuracy ±${Math.round(a.accuracy)} m` : 'Waiting for GPS…')} · keep the screen on</span>}
        {!a && last && <span className="small">Saved: {miles(last.distanceM).toFixed(2)} mi in {clock(last.durationS)}.</span>}
        {!a && !last && err && <span className="small error">{err}</span>}
      </div>
      <p className="small muted">
        Keep the app open with the screen on while you run: phones pause web apps (and their GPS) when the screen locks.
        If that happens, the time stays right and the distance is bridged in a straight line.
      </p>

      {scored.length >= 2 && (
        <section className="panel stack" style={{ marginTop: 14 }}>
          <div>
            <h3 style={{ margin: 0 }}>5K-equivalent time</h3>
            <span className="small muted">Every run converted to a 5 km time with Riegel's formula, so different distances compare. Higher on the chart is faster.</span>
          </div>
          <LineChart invert points={scored.map((r) => ({ x: new Date(r.startedAt).getTime(), y: riegel5k(r.durationS, r.distanceM), label: `${miles(r.distanceM).toFixed(2)} mi` }))}
            format={(y) => clock(y)} ariaLabel={`5K-equivalent times: ${scored.map((r) => clock(riegel5k(r.durationS, r.distanceM))).join(', ')}`} />
        </section>
      )}

      {sorted.length > 0 && <>
        <h2 style={{ margin: '20px 0 8px' }}>Runs</h2>
        <div className="rounds">
          {sorted.map((r) => {
            const rp = pace(r.durationS, r.distanceM);
            return (
              <div key={r.id} className="round-row">
                <span className="num">{new Date(r.startedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                <span className="small">{miles(r.distanceM).toFixed(2)} mi · {clock(r.durationS)} · {rp?.mi}/mi</span>
                <span className="small muted">{r.distanceM >= MIN_SCORE_M ? `5K eq. ${clock(riegel5k(r.durationS, r.distanceM))}` : 'too short to score'}{r.gaps ? ` · ${r.gaps} GPS gap${r.gaps === 1 ? '' : 's'}` : ''}</span>
                <button className="btn ghost sm" style={{ marginLeft: 'auto' }} aria-label="Delete run"
                  onClick={() => { if (confirm('Delete this run?')) void remove('runs', r.id); }}>✕</button>
              </div>
            );
          })}
        </div>
      </>}
    </main>
  );
}
