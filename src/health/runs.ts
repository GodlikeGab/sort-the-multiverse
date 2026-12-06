/**
 * Run progress: the goal is to go further in the same time (30 minutes by
 * default). GPS runs keep a per-minute trace of the distance (`Run.trace`), so
 * the distance at the goal time is known exactly; runs without a trace (older
 * runs, runs added by hand) close to the goal time are scaled to it.
 */
import { localDate, riegel5k, type Run } from './data';

/** Distances are shown in kilometres (owner choice: metric everywhere). */
export const KM = 1000;
export const km = (m: number) => m / KM;
export const fmtKm = (m: number) => `${km(m).toFixed(2)} km`;

export interface RunSettings { id: string; targetMin: number }
export const RUN_DEFAULTS: RunSettings = { id: 'main', targetMin: 30 };
export const TARGETS = [20, 30, 45, 60];

/** Distance covered in the first `min` minutes, or null if the run cannot tell. */
export function distAt(r: Run, min: number): { m: number; exact: boolean } | null {
  if (r.trace && r.trace.length >= min) return { m: r.trace[min - 1], exact: true };
  const t = min * 60;
  if (r.durationS >= t * 0.8 && r.durationS <= t * 1.25) return { m: (r.distanceM * t) / r.durationS, exact: r.durationS === t };
  return null;
}

/** Time of each full kilometre (seconds for that kilometre), from the per-minute trace. */
export function splits(r: Run): number[] {
  const tr = r.trace;
  if (!tr?.length) return [];
  const at: number[] = []; // elapsed seconds when each kilometre was reached
  let prevD = 0;
  let next = KM;
  for (let i = 0; i < tr.length; i++) {
    const d = tr[i];
    while (d >= next && d > prevD) {
      at.push(i * 60 + ((next - prevD) / (d - prevD)) * 60);
      next += KM;
    }
    prevD = d;
  }
  return at.map((t, i) => t - (at[i - 1] ?? 0));
}

const weekStart = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - x.getDay()); return x.getTime(); };

export interface RunStats {
  best: { m: number; run: Run } | null; // furthest in the goal time
  change: number | null; // % change of the goal-time distance, first → latest
  first: number | null;
  latest: number | null;
  thisWeek: number; // metres since Sunday
  lastWeek: number;
  total: number;
  count: number;
  longest: Run | null;
}

export function runStats(runs: Run[], targetMin: number): RunStats {
  const asc = runs.slice().sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const at = asc.map((r) => ({ r, d: distAt(r, targetMin) })).filter((x): x is { r: Run; d: { m: number; exact: boolean } } => !!x.d);
  const best = at.reduce<RunStats['best']>((b, x) => (!b || x.d.m > b.m ? { m: x.d.m, run: x.r } : b), null);
  const w0 = weekStart(new Date());
  const w1 = w0 - 7 * 86400_000;
  const first = at[0]?.d.m ?? null;
  const latest = at.length ? at[at.length - 1].d.m : null;
  return {
    best,
    first,
    latest,
    change: at.length >= 2 && first ? (((latest ?? 0) - first) / first) * 100 : null,
    thisWeek: asc.filter((r) => new Date(r.startedAt).getTime() >= w0).reduce((n, r) => n + r.distanceM, 0),
    lastWeek: asc.filter((r) => { const t = new Date(r.startedAt).getTime(); return t >= w1 && t < w0; }).reduce((n, r) => n + r.distanceM, 0),
    total: asc.reduce((n, r) => n + r.distanceM, 0),
    count: asc.length,
    longest: asc.reduce<Run | null>((b, r) => (!b || r.distanceM > b.distanceM ? r : b), null),
  };
}

export type ChartKind = 'goal' | 'distance' | 'pace' | 'fivek';

/** Points for the progress chart (x = time in ms). */
export function chartPoints(runs: Run[], kind: ChartKind, targetMin: number) {
  const asc = runs.slice().sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const x = (r: Run) => new Date(r.startedAt).getTime();
  if (kind === 'goal') return asc.flatMap((r) => { const d = distAt(r, targetMin); return d ? [{ x: x(r), y: km(d.m) }] : []; });
  if (kind === 'distance') return asc.map((r) => ({ x: x(r), y: km(r.distanceM) }));
  if (kind === 'pace') return asc.filter((r) => r.distanceM >= 400).map((r) => ({ x: x(r), y: r.durationS / km(r.distanceM) }));
  return asc.filter((r) => r.distanceM >= 800).map((r) => ({ x: x(r), y: riegel5k(r.durationS, r.distanceM) }));
}

/** A run typed in by hand (treadmill, or a run without the phone). */
export function manualRun(date: string, minutes: number, kms: number, id: string): Run {
  const start = new Date(`${date || localDate()}T12:00:00`);
  return { id, startedAt: start.toISOString(), durationS: Math.round(minutes * 60), distanceM: Math.round(kms * KM), gaps: 0, manual: true };
}
