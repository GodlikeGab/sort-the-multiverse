/**
 * Health section: exercises, templates (the 4-day split), workouts, runs,
 * the daily routine and the food log. Weights are in lb.
 */
import { get, list, put, putMany, remove, uid } from '../../shared/db';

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
  /** Suggestions read only sessions logged from this time on (set when the workout plan was rebuilt, December 2026); charts still show everything. */
  startAt?: string;
}

/** One exercise in a workout plan: the target sets × reps, and a weight to start from (optional). */
export interface PlanItem { exerciseId: string; sets: number; reps: number; weight?: number | null; /** Top of a rep range (8–10: reps 8, repsMax 10). */ repsMax?: number }
export interface Template { id: string; name: string; day: string; order: number; exerciseIds: string[]; items?: PlanItem[] }
export interface SetLog { weight: number | null; reps: number | null }
export interface Entry { exerciseId: string; machine: string | null; sets: SetLog[] }
export interface Workout { id: string; templateId: string | null; name: string; startedAt: string; finishedAt: string | null; entries: Entry[] }
export interface Run { id: string; startedAt: string; durationS: number; distanceM: number; gaps: number; trace?: number[]; note?: string; manual?: boolean }
export interface Step { id: string; text: string; order: number }
export interface FoodEntry { id: string; date: string; time: string; text: string }
export type PhaseKind = 'hypertrophy' | 'strength' | 'endurance' | 'power' | 'deload';
export interface HealthSettings { id: string; phase: string; phaseKind?: PhaseKind; phaseStart?: string; seeded?: boolean; seededV?: number; /** 2 once the Full body / Mid-week plan (December 2026) was added; 3 once the old 4-day split's workouts were removed. */ planV?: number; /** true for the few hours (December 2026) weights were stored in kg; `migrateLb` turns them back to lb and sets false. */ kg?: boolean }

export const RULES: Record<Kind, { label: string; plan: string; reps?: number }> = {
  hypertrophy: { label: 'Hypertrophy', plan: '3 sets of 8–10. All three sets at 10: go up one weight step next time. Stuck at 8: a small drop is offered, never forced.', reps: 8 },
  strength: { label: 'Strength', plan: '5 × 5, never to failure. A 6th rep on the last set (5-5-5-5-6): stop there, and next time is +5 lb.', reps: 5 },
  pyramid: { label: 'Pyramid', plan: 'Logged and charted, no automatic progression.' },
  maxreps: { label: 'Max reps', plan: 'One set for as many reps as possible at the fixed weight. Logged and charted.' },
};

export const localDate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// ---------- the owner's workouts ----------

/** Loads the routine the first time the Health section opens, then makes sure the current plan is there (one shared run, so two screens opening at once cannot seed it twice). */
let seeding: Promise<void> | null = null;
export function ensureSeeded(): Promise<void> {
  seeding ??= seed().then(migrateLb).then(addPlanV2).then(dropOldSplit).catch((e) => { seeding = null; throw e; });
  return seeding;
}

async function seed() {
  const s = await get<HealthSettings>('healthsettings', 'main');
  if (s?.seeded) return;
  await putMany('routine', [
    'Wake up early', 'Small snack or protein before the gym', 'Drink water', 'Lunch', 'Drink water', 'Dinner', 'Early bedtime',
  ].map((text, i) => ({ id: uid(), text, order: i })));
  // planV 0: a fresh start gets the plan below, with nothing older to replace.
  await put('healthsettings', { ...(s ?? {}), id: 'main', phase: s?.phase ?? 'Hypertrophy', seeded: true, planV: s?.planV ?? 0 });
}

interface PlanSpec { name: string; aka: string[]; kind: 'strength' | 'hypertrophy'; increment: number; weight?: number; note?: string }
const S = (name: string, aka: string[], weight: number, note?: string): PlanSpec => ({ name, aka, kind: 'strength', increment: 5, weight, note });
const H = (name: string, aka: string[], increment: number, weight?: number, note?: string): PlanSpec => ({ name, aka, kind: 'hypertrophy', increment, weight, note });

/** The owner's plan (December 2026): Full body on Monday and Friday, Mid-week on Wednesday, runs on Tuesday and Thursday. */
export const PLAN_V2: { name: string; items: PlanSpec[] }[] = [
  { name: 'Full body', items: [
    S('Barbell bench press', ['barbell bench press', 'bench press'], 225),
    H('Machine preacher curls', ['machine preacher curl', 'preacher curl'], 5, 60, 'Seat 3, chest pad 3.'),
    H('Overhead triceps extensions (cable)', ['overhead triceps extension', 'overhead tricep extension', 'cable overhead triceps extension'], 10, 170, 'Cable height 10. Slow reps. Weight = what the stack says.'),
    H('Lat pulldowns (overhand)', ['lat pulldown', 'overhand lat pulldown'], 10, 150, 'Seat 5, thigh pad 5.'),
    H('Machine lateral raises', ['machine lateral raise', 'chest-supported lateral raise machine', 'lateral raise machine'], 5, 55),
    H('Dumbbell Bulgarian split squats', ['dumbbell bulgarian split squat', 'bulgarian split squat'], 5, 50, 'Weight = one dumbbell. Back foot on a bench: seat in the highest position, backrest in the 4th slot.'),
  ] },
  { name: 'Mid-week', items: [
    S('Romanian deadlifts', ['romanian deadlift', 'rdl'], 315),
    H('Chest-supported isolateral row machine', ['plate-loaded chest-supported underhand row', 'chest-supported row'], 5, undefined, 'Plate-loaded, underhand grip.'),
    H('Machine chest flies', ['machine chest fly', 'pec deck'], 10, undefined, 'The machine with handles, not the cables.'),
    H('Cable reverse flies', ['cable reverse fly', 'reverse cable fly'], 5),
    H('Calf raises', ['calf raise'], 10),
    H('Cable crunches', ['cable crunch'], 10),
  ] },
];

/** "Barbell bench press (225 for max reps)" and "barbell bench presses" both read "barbell bench pres". */
const nameKey = (n: string) => n.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z ]+/g, ' ').split(/\s+/).filter(Boolean).map((w) => w.replace(/(es|s)$/, '')).join(' ');

/**
 * Adds the Full body and Mid-week workouts once (healthsettings `planV` 2). An exercise of the
 * same name is reused, so its history and charts stay; it takes the new name, type and weight
 * step, its notes gain the machine settings, and suggestions start over from the given weight
 * (`startAt`). A workout already called Full body or Mid-week is updated in place. Other workouts
 * stay, after these two. Weekday labels are cleared everywhere: a workout is picked from the list.
 */
async function addPlanV2() {
  const s = await get<HealthSettings>('healthsettings', 'main');
  if (!s || (s.planV ?? 1) >= 2) return;
  if (s.planV == null) { // existing data: keep a copy that Data → snapshots can bring back
    try { await (await import('../../shared/autosave')).preserveCurrent(); } catch { /* the plan still goes in */ }
  }
  const [exercises, templates] = await Promise.all([list<Exercise>('exercises'), list<Template>('templates')]);
  const now = new Date().toISOString();
  const used = new Set<string>();
  const changed: Exercise[] = [];
  const made: Template[] = [];
  for (const [ti, plan] of PLAN_V2.entries()) {
    const items: PlanItem[] = [];
    for (const spec of plan.items) {
      const keys = new Set([spec.name, ...spec.aka].map(nameKey));
      const old = exercises.find((e) => !used.has(e.id) && keys.has(nameKey(e.name)));
      const note = old?.note && spec.note && !old.note.includes(spec.note) ? `${spec.note}\n${old.note}` : (old?.note ?? spec.note);
      const ex: Exercise = {
        ...(old ?? { id: uid(), machines: [], chart: true }),
        name: spec.name, kind: spec.kind, increment: spec.increment, note, startAt: now,
      } as Exercise;
      if (old?.kind === 'maxreps') { delete ex.target; }
      used.add(ex.id);
      changed.push(ex);
      items.push(spec.kind === 'strength'
        ? { exerciseId: ex.id, sets: 5, reps: 5, weight: spec.weight ?? null }
        : { exerciseId: ex.id, sets: 3, reps: 8, repsMax: 10, weight: spec.weight ?? null });
    }
    const same = templates.find((t) => nameKey(t.name) === nameKey(plan.name));
    made.push({ ...(same ?? { id: uid() }), name: plan.name, day: '', order: ti, items, exerciseIds: items.map((i) => i.exerciseId) });
  }
  const mine = new Set(made.map((t) => t.id));
  const others = templates.filter((t) => !mine.has(t.id)).sort((a, b) => a.order - b.order)
    .map((t, i) => ({ ...t, day: '', order: made.length + i }));
  await putMany('exercises', changed);
  await putMany('templates', [...made, ...others]);
  await put('healthsettings', { ...s, planV: 2 });
}

/** The four workouts of the first split, by their exact seeded names (the owner asked to delete them, December 2026). */
const OLD_SPLIT = ['Day 1: Back, shoulders, triceps', 'Day 2: Squats', 'Day 3: Chest, biceps, forearms', 'Day 4: Full body'];

/** Removes the old split's workouts once (planV 3). Exercises and every logged session stay. */
async function dropOldSplit() {
  const s = await get<HealthSettings>('healthsettings', 'main');
  if (!s || (s.planV ?? 0) !== 2) return;
  const old = (await list<Template>('templates')).filter((t) => OLD_SPLIT.includes(t.name));
  if (old.length) {
    try { await (await import('../../shared/autosave')).preserveCurrent(); } catch { /* removal still goes ahead */ }
    for (const t of old) await remove('templates', t.id);
  }
  await put('healthsettings', { ...s, planV: 3 });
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
