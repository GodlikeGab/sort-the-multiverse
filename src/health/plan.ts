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
  if (ex?.kind === 'strength') return { exerciseId: id, sets: 3, reps: RULES.strength.reps ?? 5 };
  return { exerciseId: id, sets: 3, reps: RULES.hypertrophy.reps ?? 10 };
}

/** The plan's exercises with their targets, in order. */
export function planItems(t: Template, byId: Map<string, Exercise>): PlanItem[] {
  if (t.items) return t.items.filter((i) => byId.has(i.exerciseId));
  return t.exerciseIds.filter((id) => byId.has(id)).map((id) => defaultItem(byId.get(id), id));
}

export const targetText = (i: PlanItem, ex?: Exercise) =>
  ex?.kind === 'maxreps' ? `1 set, max reps${i.weight ? ` @ ${i.weight} lb` : ''}`
    : `${i.sets} × ${i.reps}${i.weight ? ` @ ${i.weight} lb` : ''}`;

export interface Next { weight: number | null; goUp: boolean; text: string }

/**
 * What to lift next time. Max-reps and pyramid lifts keep their own rules; for
 * everything else: when every set of the last session reached the target reps,
 * go up by the exercise's weight step; otherwise stay and beat the reps.
 */
export function nextFor(ex: Exercise, item: PlanItem, workouts: Workout[], machine: string | null): Next {
  const last = history(workouts, ex.id, machine).pop();
  if (ex.kind === 'maxreps') {
    const w = item.weight ?? ex.target ?? null;
    const best = last ? Math.max(...last.entry.sets.filter(done).map((s) => s.reps)) : null;
    return { weight: w, goUp: false, text: best ? `Last time: ${w ?? ''} × ${best}. Beat it.` : `${w ?? ''} lb for as many reps as possible.` };
  }
  if (!last) {
    const w = item.weight ?? ex.baseWeight ?? null;
    return { weight: w, goUp: false, text: w ? `Start at ${w} lb.` : 'First time: pick a starting weight.' };
  }
  const sets = last.entry.sets.filter(done);
  const reps = sets.map((s) => s.reps).join(', ');
  if (ex.kind === 'pyramid') return { weight: null, goUp: false, text: `Last time: ${sets.map((s) => `${s.weight}×${s.reps}`).join(', ')}` };
  // The last set goes to failure; reaching the target plus the rule's margin
  // (10 → 12 for hypertrophy, 5 → 8 for strength) means go up next time.
  const rule = RULES[ex.kind === 'strength' ? 'strength' : 'hypertrophy'];
  const goal = item.reps + ((rule.threshold ?? 0) - (rule.reps ?? 0));
  const lastSet = sets[sets.length - 1];
  if (lastSet.reps >= goal) {
    const next = Math.round((lastSet.weight + ex.increment) * 10) / 10;
    return { weight: next, goUp: true, text: `Last: ${lastSet.weight} lb × ${reps}. ${goal}+ on the last set: go up to ${next} lb.` };
  }
  return { weight: lastSet.weight, goUp: false, text: `Last: ${lastSet.weight} lb × ${reps}. Stay at ${lastSet.weight} lb (${goal}+ on the last set to go up).` };
}

/** How progression works for this exercise, in one line. */
export function ruleText(ex: Exercise, item: PlanItem): string {
  if (ex.kind === 'maxreps') return 'One set for max reps at a fixed weight.';
  if (ex.kind === 'pyramid') return 'Pyramid: logged and charted, no automatic weight.';
  const rule = RULES[ex.kind === 'strength' ? 'strength' : 'hypertrophy'];
  const goal = item.reps + ((rule.threshold ?? 0) - (rule.reps ?? 0));
  return `Last set to failure; ${goal}+ reps on it and the weight goes up ${ex.increment} lb.`;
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
