import { useEffect, useRef } from 'react';

/*
 * Dice and a coin that really tumble (December 2026): solids with their own faces, drawn on a canvas.
 * What is thrown is decided first (`faces`); the throw is then played back so that it ends with that
 * side up. Space: x to the right, y away from you over the table, z up; the camera looks down at it.
 */
type V = [number, number, number];
type M = [V, V, V]; // rows
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const on = (m: M, v: V): V => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
const col = (m: M, i: 0 | 1 | 2): V => [m[0][i], m[1][i], m[2][i]];
const mul = (a: M, b: M): M => a.map((r) => [dot(r, col(b, 0)), dot(r, col(b, 1)), dot(r, col(b, 2))]) as M;
const spin = ([x, y, z]: V, t: number): M => { const c = Math.cos(t), s = Math.sin(t), k = 1 - c; return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]]; };

interface Side { pts: V[]; c: V; n: V; up: V; mark: string }
/** `rest`: how high its middle is when it lies still; `round`: how much its edges are worn. */
interface Body { sides: Side[]; rest: number; round: number; stuff: 'stone' | 'gold' }

function d20(): Body {
  const f = (1 + Math.sqrt(5)) / 2, r = Math.hypot(1, f), v: V[] = [];
  for (const a of [-1, 1]) for (const b of [-f, f]) v.push([0, a / r, b / r], [a / r, b / r, 0], [b / r, 0, a / r]);
  const edge = 2 / r, near = (a: V, b: V) => Math.abs(Math.hypot(...add(a, b, -1)) - edge) < 0.01;
  const sides: Side[] = [];
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) {
    if (!near(v[i], v[j]) || !near(v[j], v[k]) || !near(v[i], v[k])) continue;
    const c = add(add(v[i], v[j]), v[k]).map((x) => x / 3) as V;
    sides.push({ pts: [v[i], v[j], v[k]], c, n: unit(c), up: unit(add(v[i], c, -1)), mark: '' });
  }
  // As on a real one, two sides across from each other make 21.
  const low = [1, 19, 3, 17, 5, 15, 7, 13, 9, 11];
  for (const s of sides) if (!s.mark) { const a = low.shift()!; s.mark = String(a); sides.find((o) => dot(o.n, s.n) < -0.99)!.mark = String(21 - a); }
  return { sides, rest: 0.795, round: 0.045, stuff: 'stone' };
}
function d6(): Body {
  const a = 0.66, make = (n: V, up: V, mark: string): Side => {
    const r = cross(up, n), c = n.map((x) => x * a) as V, at = (x: number, y: number) => add(add(c, r, x * a), up, y * a);
    return { pts: [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], c, n, up, mark };
  };
  return { sides: [make([0, 0, 1], [0, 1, 0], '1'), make([0, 0, -1], [0, 1, 0], '6'), make([0, -1, 0], [0, 0, 1], '2'), make([0, 1, 0], [0, 0, 1], '5'), make([1, 0, 0], [0, 0, 1], '3'), make([-1, 0, 0], [0, 0, 1], '4')], rest: a, round: 0.12, stuff: 'stone' };
}
function coin(): Body {
  const N = 60, h = 0.075, at = (i: number, z: number): V => [Math.cos((i / N) * 2 * Math.PI), Math.sin((i / N) * 2 * Math.PI), z];
  const sides: Side[] = Array.from({ length: N }, (_, i) => { const m = at(i + 0.5, 0); return { pts: [at(i, -h), at(i + 1, -h), at(i + 1, h), at(i, h)], c: m, n: m, up: [0, 0, 1] as V, mark: '' }; });
  const face = Array.from({ length: N }, (_, i) => i);
  sides.push({ pts: face.map((i) => at(i, h)), c: [0, 0, h], n: [0, 0, 1], up: [0, 1, 0], mark: 'Heads' }, { pts: face.map((i) => at(-i, -h)), c: [0, 0, -h], n: [0, 0, -1], up: [0, 1, 0], mark: 'Tails' });
  return { sides, rest: h, round: 0, stuff: 'gold' };
}

const TILT = 0.46, EYE = 7.4; // how far the camera leans, and how far off it is, in dice
const [ct, st] = [Math.cos(TILT), Math.sin(TILT)];
const seen = ([x, y, z]: V): V => [x, y * ct + z * st, z * ct - y * st];
const LIGHT = unit([-0.5, 0.62, 0.78]), HALF = unit(add(LIGHT, [0, 0, 1]));
const PIPS: Record<string, [number, number][]> = { 1: [[0, 0]], 2: [[-1, 1], [1, -1]], 3: [[-1, 1], [0, 0], [1, -1]], 4: [[-1, 1], [1, 1], [-1, -1], [1, -1]], 5: [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]], 6: [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]] };
/** Stone from its darkest to its lightest, and gold. */
const INK = { stone: [[9, 14, 17], [48, 63, 70], [168, 196, 205]], gold: [[92, 56, 4], [226, 164, 38], [255, 240, 190]] };
const shade = (stuff: Body['stuff'], n: V, more = 0) => {
  const l = Math.max(0, dot(n, LIGHT)), k = Math.min(2, 0.12 + l * 0.98 + Math.pow(Math.max(0, dot(n, HALF)), 26) * 0.6 + more);
  const [a, b] = k < 1 ? [INK[stuff][0], INK[stuff][1]] : [INK[stuff][1], INK[stuff][2]], t = k < 1 ? k : k - 1;
  return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(' ')})`;
};

/** One throw: where from, how it hops, and the side that ends up on top. */
interface Throw { body: Body; top: number; x: number; size: number; from: number; yaw: number; lean: number; flip: boolean }
/** When it touches the table again, as parts of the throw. */
const HOPS = [0, 0.3, 0.56, 0.75, 0.88, 1];
const high = (t: number, flip: boolean) => {
  if (t >= 1) return 0;
  if (flip) return t < 0.84 ? 9 * (t / 0.84) * (1 - t / 0.84) : 1.3 * ((t - 0.84) / 0.16) * (1 - (t - 0.84) / 0.16) * 0.5;
  const i = HOPS.findIndex((h) => h > t) - 1, a = HOPS[i], w = HOPS[i + 1] - a, x = (t - a) / w;
  return i === 0 ? 1.7 * (1 - x * x) : 18 * w * w * x * (1 - x) * 1.6;
};

/** `cy`: where the middle of the table is, from the top of the canvas. */
function paint(g: CanvasRenderingContext2D, w: number, h: number, cy: number, dpr: number, all: Throw[], t: number, lit: number) {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  g.lineJoin = 'round';
  const q = Math.pow(1 - t, 2.3);
  const placed = all.map((a) => {
    const s = a.body.sides[a.top], up: M = [cross(s.up, s.n), s.up, s.n]; // brings that side to the top, the right way round
    const go: V = [-Math.cos(a.from), -Math.sin(a.from), 0], roll = cross([0, 0, 1], go);
    const turn = a.flip ? spin([1, 0, 0], -q * Math.PI * 2 * 5) : mul(spin([0, 0, 1], a.lean + a.yaw * q), spin(roll, -q * 13));
    const lift = high(t, a.flip), far = a.flip ? 0 : q * 4.2;
    const at: V = [a.x - go[0] * far, -go[1] * far, a.body.rest + lift];
    return { ...a, m: mul(turn, up), at, lift };
  }).sort((a, b) => b.at[1] - a.at[1]);
  const put = (v: V, size: number): [number, number] => { const [x, y, z] = seen(v), k = (EYE / (EYE - z)) * size; return [w / 2 + x * k, cy - y * k]; };

  for (const p of placed) { // their shadows on the table, softer the higher they are
    const [x, y] = put([p.at[0] + 0.1 + p.lift * 0.22, p.at[1] - 0.1 - p.lift * 0.2, 0], p.size), r = p.size * (1.2 + p.lift * 0.22);
    const s = g.createRadialGradient(0, 0, r * 0.35, 0, 0, r * 1.15), k = 0.92 / (1 + p.lift * 0.8);
    s.addColorStop(0, `rgb(0 0 0 / ${k})`); s.addColorStop(0.55, `rgb(0 0 0 / ${k * 0.6})`); s.addColorStop(1, 'transparent');
    g.save(); g.translate(x, y); g.scale(1, ct); g.fillStyle = s; g.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4); g.restore();
  }
  for (const p of placed) {
    const { body, size } = p, world = (v: V) => add(on(p.m, v), p.at);
    const show = body.sides.map((s) => ({ s, n: seen(on(p.m, s.n)), c: seen(world(s.c)) })).filter(({ n, c }) => dot(n, add([0, 0, EYE], c, -1)) > 0);
    const path = (pts: V[]) => { g.beginPath(); pts.forEach((v, i) => { const [x, y] = put(world(v), size); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    if (body.round) for (const { s, n } of show) { // the worn edges first: lighter than the faces between them
      g.fillStyle = g.strokeStyle = shade(body.stuff, n, body.sides.length === 6 ? 0.24 : 0.42);
      g.lineWidth = size * body.round * 0.8;
      path(s.pts.map((v) => add(v, add(s.c, v, -1), body.round * 0.62))); g.fill(); g.stroke();
    }
    for (const { s, n } of show) {
      const face = s.pts.map((v) => add(v, add(s.c, v, -1), body.round * 1.75)), big = body.stuff === 'gold' && s.mark;
      if (big || body.round) {
        const [a, b] = [put(world(add(s.c, on([col(p.m, 0), col(p.m, 1), col(p.m, 2)], [-0.7, 0.7, 0]))), size), put(world(add(s.c, on([col(p.m, 0), col(p.m, 1), col(p.m, 2)], [0.7, -0.7, 0]))), size)];
        const wash = g.createLinearGradient(...a, ...b);
        wash.addColorStop(0, shade(body.stuff, n, big ? 0.42 : 0.2)); wash.addColorStop(1, shade(body.stuff, n, big ? -0.18 : -0.12));
        g.fillStyle = g.strokeStyle = wash;
      } else g.fillStyle = g.strokeStyle = shade(body.stuff, n);
      g.lineWidth = body.round ? size * body.round * 0.9 : 0.8;
      path(face); g.fill(); g.stroke();
      if (!s.mark) continue;
      // The mark on it: drawn flat, then laid on the face the way the face lies.
      const o = put(world(s.c), size), r = cross(s.up, s.n), e = 0.16;
      const u = put(world(add(s.c, r, e)), size), v = put(world(add(s.c, s.up, -e)), size), k = dpr / e / 100;
      g.save();
      g.setTransform((u[0] - o[0]) * k, (u[1] - o[1]) * k, (v[0] - o[0]) * k, (v[1] - o[1]) * k, o[0] * dpr, o[1] * dpr);
      const top = lit > 0 && s === body.sides[p.top], glow = s.mark === '20' ? '255 214 92' : '64 232 255';
      if (body.stuff === 'gold') {
        g.strokeStyle = 'rgb(96 58 0 / 0.5)'; g.lineWidth = 2;
        for (const x of [90, 84]) { g.beginPath(); g.arc(0, 0, x, 0, 7); g.stroke(); }
        g.lineWidth = 1; for (let i = 0; i < 60; i++) { const a = (i * Math.PI) / 30; g.beginPath(); g.moveTo(Math.cos(a) * 74, Math.sin(a) * 74); g.lineTo(Math.cos(a) * 81, Math.sin(a) * 81); g.stroke(); }
        g.font = '400 46px Marcellus, serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        g.fillStyle = 'rgb(255 250 226 / 0.75)'; g.fillText(s.mark, 0, 17.500); g.fillStyle = '#4a2c00'; g.fillText(s.mark, 0, 16);
      } else if (body.sides.length === 6) {
        for (const [x, y] of PIPS[s.mark]) {
          g.beginPath(); g.arc(x * 34, -y * 34 + 1.6, 9.500, 0, 7); g.fillStyle = 'rgb(222 240 246 / 0.34)'; g.fill();
          g.beginPath(); g.arc(x * 34, -y * 34, 9.500, 0, 7); g.fillStyle = '#05090b'; g.fill();
          if (top) { g.shadowColor = `rgb(${glow})`; g.shadowBlur = 16 * lit * dpr; g.fillStyle = `rgb(${glow} / ${lit})`; g.fill(); g.shadowBlur = 0; }
        }
      } else {
        g.font = `400 ${s.mark.length > 1 ? 47 : 54}px Marcellus, serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        g.fillStyle = 'rgb(222 240 246 / 0.3)'; g.fillText(s.mark, 0, 18.200); g.fillStyle = '#05090b'; g.fillText(s.mark, 0, 16.600);
        if (s.mark === '6' || s.mark === '9') g.fillRect(-11, 23, 22, 3);
        if (top) { g.shadowColor = `rgb(${glow})`; g.shadowBlur = 20 * lit * dpr; g.fillStyle = `rgb(${glow} / ${lit})`; g.fillText(s.mark, 0, 16.600); if (s.mark === '6' || s.mark === '9') g.fillRect(-11, 23, 22, 3); g.shadowBlur = 0; }
      }
      g.restore();
    }
  }
}

export const THROW_MS = 1150;
const BODY = { d20, d6, '2d6': d6, coin };
/** The throw itself. A new `key` throws again; with reduced motion it lies there at once. */
export function Tumble({ kind, faces, onTouch }: { kind: keyof typeof BODY; faces: string[]; /** It touches the table. */ onTouch?: () => void }) {
  const el = useRef<HTMLCanvasElement>(null), touch = useRef(onTouch);
  touch.current = onTouch;
  useEffect(() => {
    const c = el.current, g = c?.getContext('2d');
    if (!c || !g) return;
    const w = c.clientWidth, h = c.clientHeight, cy = (c.parentElement?.clientHeight ?? h) * 0.54 - c.offsetTop, dpr = Math.min(3, window.devicePixelRatio || 1), body = BODY[kind]();
    c.width = w * dpr; c.height = h * dpr;
    const all = faces.map((f, i): Throw => ({
      body, top: body.sides.findIndex((s) => s.mark === f), size: kind === 'coin' ? 74 : kind === 'd20' ? 80 : 70, x: faces.length > 1 ? (i ? 1.02 : -1.02) : 0,
      from: -Math.PI / 2 + (Math.random() - 0.5) * 1.7, yaw: (Math.random() - 0.5) * 5, lean: kind === 'coin' ? 0 : (Math.random() - 0.5) * (kind === 'd20' ? 0.2 : 0.7), flip: kind === 'coin',
    }));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { paint(g, w, h, cy, dpr, all, 1, 1); return; }
    let raf = 0, start = 0, hop = 1;
    const step = (now: number) => {
      start ||= now;
      const t = Math.min(1, (now - start) / THROW_MS), lit = Math.max(0, Math.min(1, (now - start - THROW_MS) / 260));
      if (hop < HOPS.length - 1 && t >= HOPS[hop] && kind !== 'coin') { hop++; touch.current?.(); }
      paint(g, w, h, cy, dpr, all, t, lit);
      if (lit < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <canvas ref={el} className="tumble" aria-hidden />;
}
