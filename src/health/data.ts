/**
 * Health section: exercises, templates (the 4-day split), workouts, runs,
 * the daily routine and the food log. Weights are in lb.
 */
import { get, list, put, putMany, uid } from '../hub/db';

export type Kind = 'hypertrophy' | 'strength' | 'pyramid' | 'maxreps';

export interface Exercise {
  id: string;
  name: string;
  kind: Kind;
  increment: number; // lb added when it is time to go up (the smallest plate jump)
  machines: string[]; // tags such as "Smith machine", "upstairs machine"
  defaultMachine?: string;
  chart: boolean; // shown on the Progress page
  note?: string; // e.g. the squat pyramid plan
  target?: number; // max-reps exercises: the fixed weight (bench 225)
  allTimeMax?: number; // all-time 1RM, for reference
  baseWeight?: number; // a machine's starting weight
  bar?: number; // the bar last chosen in the plate picker (0 = none, plate-loaded machine)
  libraryId?: string; // free-exercise-db entry
  image?: string | null;
  /** Second picture of the movement (free-exercise-db has a start and an end position). */
  image2?: string | null;
  description?: string;
  /** All the library's instructions, step by step. */
  instructions?: string[];
}

/** One exercise in a workout plan: the target sets × reps, and a weight to start from (optional). */
export interface PlanItem { exerciseId: string; sets: number; reps: number; weight?: number | null }
export interface Template { id: string; name: string; day: string; order: number; exerciseIds: string[]; items?: PlanItem[] }
export interface SetLog { weight: number | null; reps: number | null }
export interface Entry { exerciseId: string; machine: string | null; sets: SetLog[] }
export interface Workout { id: string; templateId: string | null; name: string; startedAt: string; finishedAt: string | null; entries: Entry[] }
export interface Run { id: string; startedAt: string; durationS: number; distanceM: number; gaps: number; trace?: number[]; note?: string; manual?: boolean }
export interface Step { id: string; text: string; order: number }
export interface FoodEntry { id: string; date: string; time: string; text: string }
export type PhaseKind = 'hypertrophy' | 'strength' | 'endurance' | 'power' | 'deload';
export interface HealthSettings { id: string; phase: string; phaseKind?: PhaseKind; phaseStart?: string; seeded?: boolean; seededV?: number; /** true for the few hours (December 2026) weights were stored in kg; `migrateLb` turns them back to lb and sets false. */ kg?: boolean }

export const RULES: Record<Kind, { label: string; plan: string; threshold?: number; reps?: number }> = {
  hypertrophy: { label: 'Hypertrophy', plan: '2 sets of 10, then a last set to failure. 12+ on the last set: go up next time.', threshold: 12, reps: 10 },
  strength: { label: 'Strength', plan: '2 sets of 5, then a last set to form failure. 8+ on the last set: go up next time.', threshold: 8, reps: 5 },
  pyramid: { label: 'Pyramid', plan: 'Logged and charted, no automatic progression.' },
  maxreps: { label: 'Max reps', plan: 'One set for as many reps as possible at the fixed weight. Logged and charted.' },
};

export const localDate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// ---------- the owner's 4-day split, loaded on first open ----------

const SEED: { day: string; name: string; exercises: (Partial<Exercise> & { name: string; kind: Kind })[] }[] = [
  { day: 'Mon', name: 'Day 1: Back, shoulders, triceps', exercises: [
    { name: 'Chest-supported T-bar row', kind: 'strength', increment: 5 },
    { name: 'Overhead press', kind: 'hypertrophy', machines: ['Smith machine'], defaultMachine: 'Smith machine', note: 'Smith machine preferred; tag the machine if it is a different one.' },
    { name: 'Plate-loaded tricep dips', kind: 'hypertrophy', increment: 5 },
    { name: 'Lat pulldown', kind: 'hypertrophy' },
  ] },
  { day: 'Tue', name: 'Day 2: Squats', exercises: [
    { name: 'Back squat pyramid', kind: 'pyramid', allTimeMax: 495, increment: 5,
      note: 'Warm-up ramp (sets of 5, then 3), one heavy single (~85–90%), then 3 back-off sets of 5 (~75%). Coming back after a few months off: build up gradually.' },
    { name: 'Cable crunches', kind: 'hypertrophy' },
  ] },
  { day: 'Wed', name: 'Day 3: Chest, biceps, forearms', exercises: [
    { name: 'Barbell bench press (225 for max reps)', kind: 'maxreps', target: 225, allTimeMax: 325, increment: 5 },
    { name: 'Machine preacher curls', kind: 'hypertrophy' },
    { name: 'Reverse curls, fixed bar', kind: 'hypertrophy' },
    { name: 'Machine chest flies', kind: 'hypertrophy' },
  ] },
  { day: 'Thu', name: 'Day 4: Full body', exercises: [
    { name: 'Romanian deadlift', kind: 'strength', baseWeight: 315, increment: 5, note: 'Slow reps, deep stretch.' },
    { name: 'Chest-supported lateral raise machine', kind: 'hypertrophy' },
    { name: 'Plate-loaded chest-supported underhand row', kind: 'hypertrophy', increment: 5 },
    { name: 'Plate-loaded isolateral chest press', kind: 'hypertrophy', increment: 5 },
    { name: 'Incline curls', kind: 'hypertrophy' },
  ] },
];

/** Loads the split the first time the Health section opens (one shared run, so two screens opening at once cannot seed it twice). */
let seeding: Promise<void> | null = null;
export function ensureSeeded(): Promise<void> {
  seeding ??= seed().then(migrateLb).catch((e) => { seeding = null; throw e; });
  return seeding;
}

async function seed() {
  const s = await get<HealthSettings>('healthsettings', 'main');
  if (s?.seeded) return;
  const exercises: Exercise[] = [];
  const templates: Template[] = [];
  SEED.forEach((day, order) => {
    const ids: string[] = [];
    for (const e of day.exercises) {
      const ex: Exercise = { id: uid(), increment: 2.5, machines: [], chart: true, ...e };
      exercises.push(ex);
      ids.push(ex.id);
    }
    templates.push({ id: uid(), name: day.name, day: day.day, order, exerciseIds: ids });
  });
  await putMany('exercises', exercises);
  await putMany('templates', templates);
  await putMany('routine', [
    'Wake up early', 'Small snack or protein before the gym', 'Drink water', 'Lunch', 'Drink water', 'Dinner', 'Early bedtime',
  ].map((text, i) => ({ id: uid(), text, order: i })));
  await put('healthsettings', { ...(s ?? {}), id: 'main', phase: s?.phase ?? 'Hypertrophy / endurance since Dec 2026', seeded: true });
}

// ---------- back to pounds ----------

/**
 * Weights were stored in kg for a few hours in December 2026 (healthsettings `kg: true`); the owner
 * wanted lifting in lb after all (their gym's plates are in pounds). This turns those weights back
 * into lb once: to the nearest 2.5 lb, kilo steps back to the usual pound steps, and a
 * "(102 kg for max reps)" name back to "(225 for max reps)". Data without `kg: true` is already lb.
 */
const toLb = (kg: number) => Math.round(kg / 0.45359237 / 2.5) * 2.5;
const STEP_LB: Record<number, number> = { 0.5: 1, 1: 2.5, 2.5: 5, 5: 10 };
function exToLb(e: Exercise): Exercise {
  const out: Exercise = { ...e, increment: STEP_LB[e.increment] ?? toLb(e.increment), name: e.name.replace(/\((\d+(?:\.\d+)?) kg for max reps\)/, (_, n: string) => `(${toLb(Number(n))} for max reps)`) };
  if (e.target != null) out.target = toLb(e.target);
  if (e.allTimeMax != null) out.allTimeMax = toLb(e.allTimeMax);
  if (e.baseWeight != null) out.baseWeight = toLb(e.baseWeight);
  return out;
}
let reverting: Promise<void> | null = null;
export function migrateLb(): Promise<void> {
  reverting ??= (async () => {
    const s = await get<HealthSettings>('healthsettings', 'main');
    if (!s || s.kg !== true) return;
    const [exercises, templates, workouts] = await Promise.all([list<Exercise>('exercises'), list<Template>('templates'), list<Workout>('workouts')]);
    if (exercises.length) await putMany('exercises', exercises.map(exToLb));
    const plans = templates.filter((t) => t.items?.some((i) => i.weight != null));
    if (plans.length) await putMany('templates', plans.map((t) => ({ ...t, items: t.items!.map((i) => (i.weight != null ? { ...i, weight: toLb(i.weight) } : i)) })));
    const logged = workouts.filter((w) => w.entries.some((en) => en.sets.some((x) => x.weight != null)));
    if (logged.length) await putMany('workouts', logged.map((w) => ({ ...w, entries: w.entries.map((en) => ({ ...en, sets: en.sets.map((x) => (x.weight != null ? { ...x, weight: toLb(x.weight) } : x)) })) })));
    await put('healthsettings', { ...s, kg: false });
  })().catch((e) => { reverting = null; throw e; });
  return reverting;
}

// ---------- progression ----------

/** Epley estimated 1RM: weight × (1 + reps / 30); a single is the weight itself. */
export const e1rm = (w: number, r: number) => (r <= 1 ? w : w * (1 + r / 30));

export const done = (s: SetLog): s is { weight: number; reps: number } => s.weight != null && s.reps != null && s.reps > 0;

/** The finished workouts' entries for one exercise (and machine), oldest first. */
export function history(workouts: Workout[], exerciseId: string, machine: string | null | undefined) {
  return workouts
    .filter((w) => w.finishedAt)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
    .flatMap((w) => w.entries
      .filter((e) => e.exerciseId === exerciseId && (machine === undefined || (e.machine ?? null) === (machine ?? null)) && e.sets.some(done))
      .map((e) => ({ at: w.startedAt, entry: e })));
}

export interface Suggestion { weight: number | null; goUp: boolean; text: string }

/** What to lift next time, from the last session on the same machine. */
export function suggest(ex: Exercise, workouts: Workout[], machine: string | null): Suggestion {
  const rule = RULES[ex.kind];
  const last = history(workouts, ex.id, machine).pop();
  if (ex.kind === 'maxreps') {
    const best = last ? Math.max(...last.entry.sets.filter(done).map((s) => s.reps)) : null;
    return { weight: ex.target ?? null, goUp: false, text: best ? `Last time: ${ex.target ?? ''} × ${best}. Beat it.` : `${ex.target ?? ''} lb for as many reps as possible.` };
  }
  if (!last) return { weight: ex.baseWeight ?? null, goUp: false, text: ex.baseWeight ? `Start at ${ex.baseWeight} lb.` : 'First time: pick a starting weight.' };
  const sets = last.entry.sets.filter(done);
  const lastSet = sets[sets.length - 1];
  const top = Math.max(...sets.map((s) => s.weight));
  const summary = sets.map((s) => s.reps).join(', ');
  if (!rule.threshold) return { weight: top, goUp: false, text: `Last time: ${sets.map((s) => `${s.weight}×${s.reps}`).join(', ')}` };
  if (lastSet.reps >= rule.threshold) {
    const next = Math.round((lastSet.weight + ex.increment) * 10) / 10;
    return { weight: next, goUp: true, text: `Last: ${lastSet.weight} lb × ${summary}. Go up to ${next} lb.` };
  }
  return { weight: lastSet.weight, goUp: false, text: `Last: ${lastSet.weight} lb × ${summary}. Stay at ${lastSet.weight} lb (${rule.threshold}+ on the last set to go up).` };
}

/** One number per session for the progress chart: best estimated 1RM, or reps for max-reps lifts. */
export function sessionMetric(ex: Exercise, e: Entry): number | null {
  const sets = e.sets.filter(done);
  if (!sets.length) return null;
  if (ex.kind === 'maxreps') {
    const at = sets.filter((s) => s.weight >= (ex.target ?? 0));
    return at.length ? Math.max(...at.map((s) => s.reps)) : null;
  }
  return Math.max(...sets.map((s) => e1rm(s.weight, s.reps)));
}

/** Starting sets for a new workout: the suggested weight, reps left to fill in. */
export function startingSets(ex: Exercise, s: Suggestion): SetLog[] {
  if (ex.kind === 'maxreps') return [{ weight: ex.target ?? s.weight, reps: null }];
  if (ex.kind === 'pyramid') return [{ weight: null, reps: null }];
  return [0, 1, 2].map(() => ({ weight: s.weight, reps: null }));
}

// ---------- runs ----------

/** Riegel: the 5 km time this run is equivalent to (T₂ = T₁ × (5000 / d)^1.06). */
export const riegel5k = (seconds: number, meters: number) => seconds * Math.pow(5000 / meters, 1.06);
export const MIN_SCORE_M = 800; // shorter runs are too unreliable to score

export const clock = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
};
/** Pace per kilometre. */
export const pace = (seconds: number, meters: number) => (meters > 50 ? { km: clock(seconds / (meters / 1000)) } : null);

// ---------- exercise library (free-exercise-db) ----------

const DB_URL = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json';
const IMG_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';
export interface LibEntry { id: string; name: string; equipment: string | null; primaryMuscles: string[]; instructions: string[]; images: string[] }

/** The open exercise database (about 1 MB), downloaded once and kept for a month. */
export async function library(): Promise<LibEntry[]> {
  const c = await get<{ at: string; data: LibEntry[] }>('cache:exercisedb', 'all');
  if (c && Date.now() - new Date(c.at).getTime() < 30 * 86400_000) return c.data;
  const res = await fetch(DB_URL);
  if (!res.ok) throw new Error('Could not download the exercise library.');
  const raw = (await res.json()) as any[];
  const data: LibEntry[] = raw.map((r) => ({
    id: r.id, name: r.name, equipment: r.equipment ?? null, primaryMuscles: r.primaryMuscles ?? [],
    instructions: r.instructions ?? [], images: r.images ?? [],
  }));
  await put('cache:exercisedb', { id: 'all', at: new Date().toISOString(), data });
  return data;
}
export const libImage = (path: string | undefined) => (path ? IMG_BASE + path : null);

// ---------- reading a machine label from a photo ----------

/**
 * Reads the text on a machine's label in the browser (Tesseract.js, loaded only
 * when needed; the first time it downloads its engine and English data, about
 * 15 MB). Returns a guess at the name and the base weight in lb.
 */
export async function readLabel(file: File, onProgress: (p: number) => void): Promise<{ name: string; baseWeight: number | null; text: string }> {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng', 1, {
    logger: (m: { status: string; progress: number }) => { if (m.status === 'recognizing text') onProgress(m.progress); },
  });
  try {
    const { data } = await worker.recognize(file);
    const text = data.text ?? '';
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    let baseWeight: number | null = null;
    // "lb" is often read as "Ib" or "1b" (l, I and 1 look alike to the reader).
    const m = /(\d+(?:[.,]\d+)?)\s*([lI1|]bs?|pounds?|kgs?)\b/i.exec(text);
    if (m) {
      const v = Number(m[1].replace(',', '.'));
      baseWeight = /kg/i.test(m[2]) ? Math.round(v * 2.20462 * 2) / 2 : v;
    }
    // The name: the longest mostly-letters line near the top.
    const words = lines.filter((l) => /[a-z]{3}/i.test(l) && !/\d{2,}/.test(l)).slice(0, 4);
    const name = words.sort((a, b) => b.length - a.length)[0] ?? '';
    const tidy = name.replace(/[^\p{L}\p{N} '&/-]+/gu, ' ').replace(/\s+/g, ' ').trim();
    // Labels are often all capitals: "SEATED LEG PRESS" becomes "Seated Leg Press".
    const cased = tidy.toLowerCase().replace(/(^|[\s/-])(\p{L})/gu, (_m, sep: string, ch: string) => sep + ch.toUpperCase());
    return { name: cased, baseWeight, text };
  } finally {
    await worker.terminate();
  }
}

export async function allWorkouts() { return list<Workout>('workouts'); }
