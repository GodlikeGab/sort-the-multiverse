import { hearing, onceAwake, setVoice, type Sound } from '../../shared/sound';

/**
 * The sounds of the forge: a blow of the hammer for every decision, and iron for everything else that is
 * pressed. Nothing is downloaded: every sound is reckoned once, the way struck metal sounds.
 * A piece of iron rings in many tones at once that are no harmony, the high ones dying first, after the
 * short noise of the blow itself; steam is noise that gets darker. Each is then played a little higher or
 * lower than the last time, as no two blows are alike, in a small dark room.
 * A phone's speaker carries next to nothing below 400 a second: what is deep is given overtones, by which the ear
 * hears it all the same, and what runs is kept bright enough to be heard at all.
 */
export type Ring = 'keep' | 'maybe' | 'cut' | 'click' | 'latch' | 'finish' | 'pour' | 'quench';

/** What rings: how high, how long (s), how loud, and which tones of it (times the first, loudness, share of the time). */
interface Metal { at: number; long: number; loud: number; tones: [number, number, number][]; /** The noise of the blow: how much, how dark (0 to 1), how long. */ blow: [number, number, number]; /** The weight behind it. */ thud?: [number, number] }
const ANVIL: [number, number, number][] = [[1, 1, 1], [1.004, 0.55, 0.92], [1.58, 0.34, 0.6], [2.24, 0.62, 0.72], [2.92, 0.3, 0.42], [3.86, 0.36, 0.38], [5.12, 0.2, 0.24], [6.63, 0.14, 0.15], [8.4, 0.08, 0.1]];
const PLATE: [number, number, number][] = [[1, 1, 1], [1.47, 0.7, 0.7], [2.09, 0.5, 0.6], [2.56, 0.42, 0.4], [3.39, 0.26, 0.3], [4.9, 0.16, 0.2]];
const METALS: Record<'keep' | 'maybe' | 'cut' | 'click' | 'latch', Metal> = {
  // Kept: the hammer rings out on the anvil. Maybe: a light tap, soon still. Cut: the heavy blow that parts it.
  keep: { at: 1180, long: 1.05, loud: 0.3, tones: ANVIL, blow: [0.5, 0.25, 0.012], thud: [150, 0.3] },
  maybe: { at: 690, long: 0.34, loud: 0.3, tones: PLATE, blow: [0.4, 0.5, 0.01], thud: [130, 0.35] },
  cut: { at: 262, long: 0.3, loud: 0.36, tones: PLATE, blow: [0.85, 0.35, 0.03], thud: [74, 0.95] },
  click: { at: 1720, long: 0.06, loud: 0.07, tones: PLATE, blow: [0.35, 0.3, 0.005] },
  latch: { at: 980, long: 0.12, loud: 0.09, tones: PLATE, blow: [0.4, 0.35, 0.007], thud: [170, 0.3] },
};

/** A deep tone with its overtones. */
const deep = (x: number, over: number) => 0.78 * Math.tanh(2.8 * Math.sin(x)) + 0.32 * Math.sin(over * x + 1) + 0.24 * Math.sin((over + 2) * x);
function hit(m: Metal, rate: number, out: Float32Array, from = 0, loud = 1, tune = 1) {
  const start = Math.round(from * rate), n = Math.min(out.length - start, Math.round(m.long * 1.6 * rate) + 400), sum = m.tones.reduce((a, t) => a + t[1], 0);
  // Every tone is a hand going round that gets shorter: far cheaper than asking for its sine each time.
  const all = m.tones.map(([x, g, d], k) => { const a = (2 * Math.PI * m.at * tune * x) / rate, e = Math.exp(-6 / (m.long * d * rate)); return [g * Math.cos(k * 1.9), g * Math.sin(k * 1.9), Math.cos(a) * e, Math.sin(a) * e]; });
  let dark = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate; let v = 0;
    for (const h of all) { const [x, y, c, s] = h; v += y; h[0] = x * c - y * s; h[1] = x * s + y * c; }
    dark += (Math.random() * 2 - 1 - dark) * (1 - m.blow[1]);
    let w = (v / sum) * Math.min(1, t / 0.0006) + dark * m.blow[0] * Math.exp(-t / m.blow[2]);
    if (m.thud) w += m.thud[1] * deep(2 * Math.PI * m.thud[0] * (t + 0.012 * (1 - Math.exp(-t / 0.02))), Math.round(600 / m.thud[0])) * Math.exp(-t / 0.05);
    out[start + i] += w * m.loud * loud;
  }
}
/** Steam, or metal running: noise between two depths, swelling and dying as `shape` says. */
function hiss(rate: number, out: Float32Array, from: number, long: number, loud: number, shape: (x: number) => number, soft: (x: number) => number, deep = 0.004) {
  let a = 0, b = 0, c = 0; const start = Math.round(from * rate), n = Math.min(out.length - start, Math.round(long * rate));
  for (let i = 0; i < n; i++) { const x = i / n, r = Math.random() * 2 - 1, k = soft(x); a += (r - a) * k; b += (a - b) * k; c += (b - c) * deep; out[start + i] += (b - c) * loud * shape(x); }
}
const LONG: Record<Ring, number> = { keep: 1.5, maybe: 0.55, cut: 0.6, click: 0.12, latch: 0.24, finish: 2.4, pour: 1.7, quench: 1.3 };
function make(r: Ring, rate: number) {
  const d = new Float32Array(Math.round(LONG[r] * rate));
  if (r === 'finish') { hit(METALS.keep, rate, d, 0, 0.6, 0.75); hit(METALS.keep, rate, d, 0.17, 0.75, 0.89); hit(METALS.keep, rate, d, 0.4, 1.15, 1.12); hiss(rate, d, 0.46, 1.2, 0.1, (x) => Math.exp(-4 * x), (x) => 0.5 - 0.35 * x); }
  else if (r === 'pour') hiss(rate, d, 0, 1.7, 1.1, (x) => Math.sin(Math.PI * Math.min(1, x * 1.02)) ** 1.4 * (0.75 + 0.25 * Math.sin(x * 46 + Math.sin(x * 17) * 3)), (x) => 0.05 + 0.08 * x, 0.012);
  else if (r === 'quench') hiss(rate, d, 0, 1.3, 0.16, (x) => Math.min(1, x * 40) * Math.exp(-4.4 * x) * (0.85 + 0.3 * Math.random()), (x) => 0.62 - 0.46 * x);
  else hit(METALS[r], rate, d);
  const e = Math.min(d.length, 600); for (let i = 0; i < e; i++) d[d.length - 1 - i] *= i / e; // it ends in silence, not in a click
  return d;
}

let room: { ctx: AudioContext; into: GainNode } | null = null;
const made = new Map<Ring, AudioBuffer>();
function roomOf(ctx: AudioContext) {
  if (room?.ctx === ctx) return room.into;
  made.clear();
  setTimeout(() => ready(ctx), 400);
  const into = ctx.createGain(), all = ctx.createDynamicsCompressor(), wet = ctx.createGain(), hall = ctx.createConvolver();
  const n = Math.round(ctx.sampleRate * 0.7), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let k = 0; for (let i = 0; i < n; i++) { const x = i / n; k += (Math.random() * 2 - 1 - k) * (0.6 - 0.5 * x); d[i] = k * Math.exp(-6.5 * x) * Math.min(1, i / 260); } }
  hall.buffer = b; wet.gain.value = 0.32; all.threshold.value = -16; all.ratio.value = 5;
  into.connect(all); into.connect(hall).connect(wet).connect(all); all.connect(ctx.destination);
  room = { ctx, into };
  return into;
}
/** Lets one be heard; `later` in seconds, so that a blow falls when it is seen to. */
export function ring(r: Ring, later = 0, loud = 1) {
  const ctx = hearing();
  if (ctx) sound(ctx, r, later, loud); else onceAwake(() => ring(r, later, loud));
}
function bufferOf(ctx: AudioContext, r: Ring) {
  let b = made.get(r);
  if (!b) { const d = make(r, ctx.sampleRate); b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.getChannelData(0).set(d); made.set(r, b); }
  return b;
}
/** The others are made ready in the quiet after the first, so that the first swipe need not wait for its blow. */
function ready(ctx: AudioContext) { const next = (Object.keys(LONG) as Ring[]).find((r) => !made.has(r)); if (next && room?.ctx === ctx) setTimeout(() => { bufferOf(ctx, next); ready(ctx); }, 120); }
function sound(ctx: AudioContext, r: Ring, later = 0, loud = 1) {
  const into = roomOf(ctx);
  const b = bufferOf(ctx, r);
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = b; s.playbackRate.value = 1 + (Math.random() - 0.5) * 0.05; g.gain.value = loud * (0.9 + Math.random() * 0.2);
  s.connect(g).connect(into); s.start(ctx.currentTime + later);
}
const AS: Partial<Record<Sound, Ring>> = { tap: 'click', toggle: 'latch', remove: 'quench', success: 'finish' };
/** The sounds every app has are of iron here. */
export const forgeSounds = () => setVoice((s, ctx) => { const r = AS[s]; if (r) sound(ctx, r); return !!r; });
/** For looking at a sound without hearing it (tests). */
export const wave = make;
