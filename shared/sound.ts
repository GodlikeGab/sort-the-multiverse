import { lsKey } from './app';

/**
 * Interface sounds (premium refresh, December 2026: "some sounds"), synthesized with Web Audio,
 * so there are no files to download. Quiet on purpose: a soft tick for presses, a rising pair for
 * toggles, a small bell chord for real accomplishments. On an iPhone, Web Audio follows the
 * silent switch. Off with the Sounds switch on the Data page (localStorage `sounds` = 'off').
 */
export type Sound = 'tap' | 'toggle' | 'success' | 'remove' | 'tick' | 'go' | 'ease' | 'record';

let ctx: AudioContext | null = null;
const KEY = lsKey('sounds');

export const soundsOn = () => localStorage.getItem(KEY) !== 'off';
export const setSoundsOn = (on: boolean) => { if (on) localStorage.removeItem(KEY); else localStorage.setItem(KEY, 'off'); };

/** Creates or wakes the audio context; browsers allow this only during a tap. */
export function unlockAudio() {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    // Suspended, or on an iPhone "interrupted": a call came in, or the app was in the background.
    if (ctx.state !== 'running') void ctx.resume().catch(() => {});
  } catch { /* no audio */ }
}

function tone(freq: number, at: number, dur: number, gain: number, type: OscillatorType = 'sine', glideTo?: number) {
  if (!ctx) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/** An app can have a sound of its own for any of these: true when it has played it. */
let voice: ((s: Sound, ctx: AudioContext) => boolean) | null = null;
export const setVoice = (v: typeof voice) => { voice = v; };
/** For an app's further sounds: the context, if anything may be heard now. */
export function hearing(): AudioContext | null {
  last = performance.now();
  if (!soundsOn()) return null;
  unlockAudio();
  return ctx && ctx.state === 'running' ? ctx : null;
}

let last = 0;
/** Whether a sound was asked for a moment ago (boot.tsx: the usual tap stays quiet then). */
export const justPlayed = () => performance.now() - last < 250;
/** The first tap after a silence wakes the sound, which takes a phone a moment: it is heard as soon as it is awake, if that is soon. */
let waking = false;
export function onceAwake(again: () => void) {
  if (!ctx || waking || !soundsOn()) return;
  waking = true;
  const from = performance.now(), c = ctx;
  window.setTimeout(() => { waking = false; }, 600);
  void c.resume().then(() => { if (waking && c.state === 'running' && performance.now() - from < 300) again(); }).catch(() => {});
}
export function play(s: Sound) {
  const on = hearing();
  if (!on) { onceAwake(() => play(s)); return; }
  if (voice?.(s, on)) return;
  switch (s) {
    case 'tap': tone(1650, 0, 0.035, 0.035, 'sine', 1100); break;
    case 'toggle': tone(880, 0, 0.05, 0.04); tone(1320, 0.045, 0.07, 0.04); break;
    case 'remove': tone(700, 0, 0.09, 0.04, 'sine', 420); break;
    // Cues meant to be heard across a gym or from a pocket, so louder than the rest.
    case 'tick': tone(660, 0, 0.09, 0.14, 'triangle'); break;
    case 'go': [0, 0.16, 0.32].forEach((t, i) => tone(i === 2 ? 1320 : 990, t, i === 2 ? 0.4 : 0.11, 0.3, 'triangle')); break;
    case 'ease': tone(660, 0, 0.18, 0.28, 'triangle'); tone(440, 0.2, 0.42, 0.28, 'triangle'); break;
    case 'record': [784, 1046.5, 1318.5, 1568, 2093].forEach((f, i) => { tone(f, i * 0.055, 0.5, 0.07, 'triangle'); tone(f * 2, i * 0.055, 0.25, 0.014); }); break;
    case 'success':
      // A soft bell chord: C6, E6, G6, then C7, each with a quiet octave shimmer.
      [1046.5, 1318.5, 1568, 2093].forEach((f, i) => {
        tone(f, i * 0.07, 0.9 - i * 0.1, 0.06 - i * 0.008);
        tone(f * 2, i * 0.07, 0.35, 0.012, 'triangle');
      });
      break;
  }
}
