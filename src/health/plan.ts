/**
 * Training phase, workout plans and exercise stats for the Train screen.
 *
 * A workout plan (a Template) lists exercises with target sets × reps and an
 * optional starting weight. Plans made before plans had targets only list
 * exercise ids; `planItems` fills in targets from each exercise's type.
 */
import {
  done, e1rm, history, RULES, sessionMetric,
  type Exercise, type HealthSettings, type PhaseKind, type PlanItem, type SetLog, type Template, type Workout,
} from './data';

export const PHASES: { v: PhaseKind; label: string; plan: string; sets: number; reps: number }[] = [
  { v: 'hypertrophy', label: 'Hypertrophy', plan: 'Muscle size: moderate weight, 8–12 reps.', sets: 3, reps: 10 },
  { v: 'strength', label: 'Strength', plan: 'Heavier weight, 3–6 reps, longer rests.', sets: 3, reps: 5 },
  { v: 'endurance', label: 'Endurance', plan: 'Lighter weight, 15+ reps, short rests.', sets: 3, reps: 15 },
  { v: 'power', label: 'Power', plan: 'Explosive reps: 3–5 fast reps, full recovery.', sets: 5, reps: 3 },
  { v: 'deload', label: 'Deload', plan: 'An easy week or two: about half the usual volume.', sets: 2, reps: 8 },
];
export const phaseOf = (k: PhaseKind | undefined) => PHASES.find((p) => p.v === k) ?? PHASES[0];

/** The phase and start date, reading the older free-text phase when that is all there is. */
export function currentPhase(s: HealthSettings): { kind: PhaseKind; start: string | null } {
  if (s.phaseKind) return { kind: s.phaseKind, start: s.phaseStart ?? null };
  const text = (s.phase ?? '').toLowerCase();
  const kind = PHASES.find((p) => text.includes(p.v))?.v ?? 'hypertrophy';
  // "… since Dec 2026" → the first of that month.
  const m = /since ([a-z]{3})[a-z]* (\d{4})/.exec(text);
  const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const mi = m ? months.indexOf(m[1]) : -1;
  return { kind, start: mi >= 0 ? `${m![2]}-${String(mi + 1).padStart(2, '0')}-01` : null };
}

/** Week number in the phase (1 in its first week), or null without a start date. */
export function phaseWeek(start: string | null): number | null {
  if (!start) return null;
  const days = Math.floor((Date.now() - new Date(`${start}T00:00:00`).getTime()) / 86400_000);
  return days < 0 ? null : Math.floor(days / 7) + 1;
}

/** The one-line summary shown on the hub's Health tile. */
export function phaseLine(kind: PhaseKind, start: string | null): string {
  const p = phaseOf(kind).label;
  if (!start) return p;
  const week = phaseWeek(start);
  return week ? `${p} · week ${week}` : `${p} from ${new Date(`${start}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
}

/** Default target for an exercise that has none yet. */
function defaultItem(ex: Exercise | undefined, id: string): PlanItem {
  if (ex?.kind === 'maxreps') return { exerciseId: id, sets: 1, reps: 0, weight: ex.target ?? null };
  if (ex?.kind === 'pyramid') return { exerciseId: id, sets: 5, reps: 5 };
  if (ex?.kind === 'strength') return { exerciseId: id, sets: 5, reps: RULES.strength.reps ?? 5 };
  return { exerciseId: id, sets: 3, reps: 8, repsMax: 10 };
}

/** The plan's exercises with their targets, in order. */
export function planItems(t: Template, byId: Map<string, Exercise>): PlanItem[] {
  if (t.items) return t.items.filter((i) => byId.has(i.exerciseId));
  return t.exerciseIds.filter((id) => byId.has(id)).map((id) => defaultItem(byId.get(id), id));
}

/** "8–10", or "5" without a range. */
export const repsText = (i: PlanItem) => (i.repsMax && i.repsMax > i.reps ? `${i.reps}–${i.repsMax}` : String(i.reps));

export const targetText = (i: PlanItem, ex?: Exercise) =>
  ex?.kind === 'maxreps' ? `1 set, max reps${i.weight ? ` @ ${i.weight} lb` : ''}`
    : `${i.sets} × ${repsText(i)}${i.weight ? ` @ ${i.weight} lb` : ''}`;

/** The reps that count as a full set: the top of the range (10 of 8–10); on a 5 × 5 strength lift, the 6th rep on the last set. */
export function topReps(ex: Exercise, item: PlanItem, setIndex: number, setCount: number): number {
  if (ex.kind === 'strength') return setIndex === setCount - 1 ? item.reps + 1 : item.reps;
  return item.repsMax ?? item.reps;
}

export interface Next {
  weight: number | null;
  goUp: boolean;
  text: string;
  /** Hypertrophy lifts stuck at the bottom of the range: a lighter weight to offer (never applied by itself). */
  drop?: number | null;
}

const round = (w: number) => Math.round(w * 10) / 10;

/**
 * What to lift next time, from the last session on the same machine since the
 * exercise's `startAt`. You can always type something else.
 * - Strength (5 × 5): every set at 5 and a 6th rep on the last set → up 5 lb (the weight step).
 * - Hypertrophy (3 × 8–10): every set at 10 → up one weight step; every set at 8 or under → a drop is offered.
 * Max-reps and pyramid lifts keep their own rules.
 */
export function nextFor(ex: Exercise, item: PlanItem, workouts: Workout[], machine: string | null): Next {
  const last = history(workouts, ex.id, machine).filter((h) => !ex.startAt || h.at >= ex.startAt).pop();
  if (ex.kind === 'maxreps') {
    const w = item.weight ?? ex.target ?? null;
    const best = last ? Math.max(...last.entry.sets.filter(done).map((s) => s.reps)) : null;
    return { weight: w, goUp: false, text: best ? `Last time: ${w ?? ''} × ${best}. Beat it.` : `${w ?? ''} lb for as many reps as possible.` };
  }
  if (!last) {
    const w = item.weight ?? ex.baseWeight ?? null;
    return { weight: w, goUp: false, text: w ? `Start at ${w} lb.` : 'First time: the weight you log becomes the starting point.' };
  }
  const sets = last.entry.sets.filter(done);
  const reps = sets.map((s) => s.reps).join('-');
  if (ex.kind === 'pyramid') return { weight: null, goUp: false, text: `Last time: ${sets.map((s) => `${s.weight}×${s.reps}`).join(', ')}` };
  const w = sets[sets.length - 1].weight;
  const enough = sets.length >= Math.max(1, item.sets);
  if (ex.kind === 'strength') {
    const allFive = sets.every((s) => s.reps >= item.reps);
    const sixth = sets[sets.length - 1].reps >= item.reps + 1;
    if (enough && allFive && sixth) {
      const next = round(w + ex.increment);
      return { weight: next, goUp: true, text: `Last: ${w} lb × ${reps}. The 6th rep was there: ${next} lb.` };
    }
    return { weight: w, goUp: false, text: `Last: ${w} lb × ${reps}. Stay at ${w} lb.` };
  }
  const top = item.repsMax ?? item.reps;
  if (enough && sets.every((s) => s.reps >= top)) {
    const next = round(w + ex.increment);
    return { weight: next, goUp: true, text: `Last: ${w} lb × ${reps}. All sets at ${top}: up to ${next} lb.` };
  }
  const stuck = item.repsMax && item.repsMax > item.reps && sets.every((s) => s.reps <= item.reps) && w - ex.increment > 0;
  return {
    weight: w, goUp: false,
    text: `Last: ${w} lb × ${reps}. Stay at ${w} lb until every set reaches ${top}.`,
    drop: stuck ? round(w - ex.increment) : null,
  };
}

/** How progression works for this exercise, in one line. */
export function ruleText(ex: Exercise, item: PlanItem): string {
  if (ex.kind === 'maxreps') return 'One set for max reps at a fixed weight.';
  if (ex.kind === 'pyramid') return 'Pyramid: logged and charted, no automatic weight.';
  if (ex.kind === 'strength') return `No failure. If a 6th rep is there on the last set, do it and stop: next time is +${ex.increment} lb.`;
  const top = item.repsMax ?? item.reps;
  return `When every set reaches ${top}, the weight goes up ${ex.increment} lb next time.`;
}

/** The sets a new workout starts with: the target number of sets at the suggested weight. */
export function setsFor(ex: Exercise, item: PlanItem, n: Next): SetLog[] {
  if (ex.kind === 'maxreps') return [{ weight: n.weight, reps: null }];
  return Array.from({ length: Math.max(1, item.sets) }, () => ({ weight: n.weight, reps: null }));
}

export interface ExerciseStats {
  sessions: number;
  points: { x: number; y: number }[]; // estimated 1RM (or reps) per session
  firstTop: number | null; // heaviest weight in the first session
  lastTop: number | null; // heaviest weight in the latest session
  change: number | null; // % change of the session metric, first → latest
  best: { weight: number; reps: number; at: string } | null; // best set by estimated 1RM
  recent: { at: string; sets: { weight: number; reps: number }[] }[]; // newest first
  unit: 'lb' | 'reps';
}

/** Everything the exercise sheet shows about past sessions, across all machines. */
export function statsFor(ex: Exercise, workouts: Workout[]): ExerciseStats {
  const all = history(workouts, ex.id, undefined);
  const points = all
    .map((h) => ({ x: new Date(h.at).getTime(), y: sessionMetric(ex, h.entry) }))
    .filter((p): p is { x: number; y: number } => p.y != null);
  const tops = all.map((h) => Math.max(...h.entry.sets.filter(done).map((s) => s.weight)));
  let best: ExerciseStats['best'] = null;
  for (const h of all) {
    for (const s of h.entry.sets.filter(done)) {
      if (!best || e1rm(s.weight, s.reps) > e1rm(best.weight, best.reps)) best = { weight: s.weight, reps: s.reps, at: h.at };
    }
  }
  const first = points[0]?.y;
  const latest = points[points.length - 1]?.y;
  return {
    sessions: all.length,
    points,
    firstTop: tops[0] ?? null,
    lastTop: tops[tops.length - 1] ?? null,
    change: points.length >= 2 && first ? ((latest - first) / first) * 100 : null,
    best,
    recent: all.slice(-5).reverse().map((h) => ({ at: h.at, sets: h.entry.sets.filter(done) })),
    unit: ex.kind === 'maxreps' ? 'reps' : 'lb',
  };
}

/** How long a finished workout took, as "1 h 05 min" or "48 min". */
export function duration(w: Workout): string | null {
  if (!w.finishedAt) return null;
  const min = Math.round((new Date(w.finishedAt).getTime() - new Date(w.startedAt).getTime()) / 60000);
  if (min <= 0 || min > 600) return null;
  return min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min` : `${min} min`;
}
