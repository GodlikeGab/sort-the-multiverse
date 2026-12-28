import basinMap from './iron/basin-map.webp';
import cardMap from './iron/card-map.webp';
import film from './iron/flames.webp';
import moldMap from './iron/mold-map.webp';

/**
 * The fire of the forge: liquid metal in the channels of the molds, one for each temper, and flames (owner,
 * December 28, 2026: "flames representing the colors of the deck"). The graphics chip draws both, from two
 * small programs.
 * There is one drawing surface for the whole app; every place that shows fire has a plain canvas that
 * gets a copy of it, so a page can hold many. The iron itself is a picture (drawings/iron.py), and
 * `*-map.webp` says where the eye sees metal and where its light falls on the iron.
 *
 * It draws about 30 times a second, only what is on the screen, and not at all while `calm()` holds it
 * (a card is under the finger or in the air). With reduced motion everything is drawn once and stands.
 */
export type Kind = 'mold' | 'card' | 'basin' | 'fire';
export type Rgb = [number, number, number];
/** Metal in a channel: from the front up both sides `front`, from the back down `back` (0 to 1). */
export interface Fire {
  kind: Kind;
  /** How full each channel is, the outer first. */
  pour?: number[];
  /** The basin only: another metal, from the back down. */
  back?: number; hue?: Rgb; backHue?: Rgb;
  /** The flames: their colours from left to right, and how high they stand (0 to 1). */
  hues?: Rgb[]; high?: number;
  /** Behind a mold that leans back: how much higher its far edge lies than its sides. */
  lift?: number;
  /** Drawn once and left. */
  still?: boolean;
}

const HEAD = `precision highp float; varying vec2 q; uniform float t; uniform vec2 size;
float h1(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float no(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * no(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s / .9375; }
float f2(vec2 p){ return no(p) * .68 + no(mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3) * .32; }
`;
/** Metal. `kind`: 0 the round mold as the page leans it back, 1 the one round a card, 2 the basin from above. Measures as in drawings/shapes.py. */
const METAL = HEAD + `uniform float kind; uniform vec4 pour; uniform float back; uniform vec3 hue, backHue; uniform sampler2D map;
vec3 heat(float x, vec3 c){ // cold skin, the colour itself, white
  vec3 deep = c * c * .16, a = mix(deep, c * .55, smoothstep(.05, .42, x)); a = mix(a, c, smoothstep(.38, .66, x)); return mix(a, mix(c, vec3(1.), .86), smoothstep(.66, 1.04, x)); }
void main(){
  float seen = texture2D(map, vec2(q.x, q.y * .5 + .5)).r, glow = texture2D(map, vec2(q.x, q.y * .5)).r;
  if (seen + glow < .01) { gl_FragColor = vec4(0.); return; }
  float r, len, whole, wide; vec4 at; // across the channels, along them, once along, and where they lie
  if (kind < .5) {
    vec3 c = vec3(0., .574, 2.24), p = vec3((q.x - .5) * 1.12, mix(-.5, .25, q.y), 0.), n = vec3(0., .93969, .34202);
    vec3 e = p - c, o = c + e * ((-1.5 / 224. - dot(c, n)) / dot(e, n)); vec2 g = vec2(o.x, o.y * .34202 - o.z * .93969) * 224.;
    r = length(g); float a = acos(clamp(-g.y / max(r, .01), -1., 1.)); at = vec4(94., 82., 70., 58.); len = a * r; whole = 3.14159 * r; wide = 3.5;
  } else if (kind < 1.5) {
    vec2 g = vec2((q.x - .5) * 184.4, (q.y - .5) * 224.2), b = vec2(45.2, 65.05), d = vec2(abs(g.x), g.y);
    vec2 k = abs(g) - b; r = length(max(k, 0.)) + min(max(k.x, k.y), 0.) - 4.8; float R = max(r + 4.8, .01);
    float turn = 1.5708 * R; whole = 2. * b.x + 2. * turn + 2. * b.y;
    if (d.y < -b.y) len = d.x < b.x ? d.x : b.x + R * atan(d.x - b.x, -(d.y + b.y));
    else if (d.y < b.y) len = b.x + turn + d.y + b.y;
    else len = d.x > b.x ? b.x + turn + 2. * b.y + R * atan(d.y - b.y, d.x - b.x) : whole - d.x;
    at = vec4(31.2, 23., 14.8, 6.6); wide = 2.3;
  } else {
    vec2 g = (q - .5) * 224.; r = length(g); float a = acos(clamp(-g.y / max(r, .01), -1., 1.)); at = vec4(86.); len = a * r; whole = 3.14159 * r; wide = 9.;
  }
  vec4 off = abs(r - at); float near = min(min(off.x, off.y), min(off.z, off.w));
  float full = near == off.x ? pour.x : near == off.y ? pour.y : near == off.z ? pour.z : pour.w, y = near / wide;
  // Its head is round and never quite still.
  float swell = sin(t * .9 + r) * .5, head = full * (whole + wide * 2.) - wide * y * y * 1.5 + swell * step(full, .999), rear = back * (whole + wide * 2.) - wide * y * y * 1.5;
  float a = step(.0005, full) * smoothstep(-.6, .6, head - len), b = step(.0005, back) * smoothstep(-.6, .6, rear - (whole - len)); b *= 1. - a;
  float side = (r - at.x) / wide, u = (b > .5 ? whole - len : len) / wide;
  // The stream: long threads that part and close, and a thin skin that forms on it and tears.
  vec2 f = vec2(u * .16 - t * .34, side * .55); float w1 = f2(f + vec2(0., t * .05)), w2 = f2(f * vec2(1.9, 1.5) + vec2(-t * .25, w1 * 2.2));
  float skin = f2(vec2(u * .42 - t * .5, side * 1.1) + 1.8 * vec2(w1, w2));
  float x = .55 + (w2 - .5) * .85 + (skin - .5) * .8 - .36 * y * y * y;
  float tip = exp(-max(0., head - len) / (wide * 1.6)) * step(full, .999); x += .22 * tip;
  vec3 c = heat(x, b > .5 ? backHue : hue);
  // The mouth of the furnace, thrown back by its ripples: one soft streak along the middle.
  float sh = 1. - clamp(abs((skin - .5) * 3.4 + side * .9) * 2.1, 0., 1.); c += vec3(.72, .92, 1.) * sh * sh * smoothstep(.4, .8, x) * .42;
  float m = seen * max(a, b);
  // What it throws on the iron: only from where it has got to.
  vec4 z = exp(-off * off / (wide * wide * 7.)) + 1e-5, on = smoothstep(-26., 14., pour * whole - len) * step(.0005, pour); float reach = dot(z, on) / dot(z, vec4(1.));
  float reachB = smoothstep(-26., 14., back * whole - (whole - len)) * step(.0005, back);
  float g = glow * (.92 + .16 * no(vec2(len * .03 - t * .7, t * .6))); vec3 l = (hue * reach + backHue * reachB * (1. - reach)) * g * .85;
  float la = max(l.r, max(l.g, l.b)); gl_FragColor = vec4(mix(l, c, m), mix(la, 1., m));
}`;
/**
 * Flames. What burns is a fire that was once worked out as gas (drawings/fire.py) and is played from its pictures: 112 of them in
 * `flames.webp`, 14 in a row. A pass takes 96 and the next is lit under it; each lies elsewhere and half of them are mirrored, so the
 * same fire is never seen twice, nor on both sides at once. The colours are given here, the glow and the sparks.
 */
const FLAMES = HEAD + `uniform vec3 hues[5]; uniform float high, fold, lift; uniform sampler2D map;
float one(float n, vec2 p){ float r = floor((n + .5) / 14.); return texture2D(map, vec2((n - r * 14. + (2. + fract(p.x) * 256.) / 260.) / 14., 1. - (r + 1. - clamp(p.y, .004, .996)) / 8.)).r; }
float film(float n, vec2 p){ float i = floor(n), x = mix(one(i, p), one(min(i + 1., 111.), p), n - i); return x * x * 1.05; }
float burn(float t, vec2 p, float seed){
  if (p.y > .996) return 0.;
  float n = t * 26. / 96. + seed * 7.31, k = floor(n), at = (n - k) * 96., a = h1(vec2(k, seed)), b = h1(vec2(k - 1., seed));
  float x = film(at, vec2((a > .5 ? p.x : -p.x) + a * 9., p.y));
  if (at < 16.) { float w = clamp(at / 16. * 1.7 - p.y * .7, 0., 1.); x = x * w + film(at + 96., vec2((b > .5 ? p.x : -p.x) + b * 9., p.y)) * (1. - w); }
  return x * smoothstep(1., .84, p.y); }
float spark(vec2 p, float k){
  vec2 g = vec2(p.x * 9. + k * 3.7, p.y * 6. - t * (.8 + .5 * k)), id = floor(g); float h = h1(id + k * 17.);
  if (h < .78) return 0.;
  vec2 o = vec2(.5 + .34 * sin(t * (1.2 + h * 2.) + h * 60.), .25 + .5 * h1(id.yx + 3.)); float d = length((g - id - o) * vec2(1., .74));
  return (smoothstep(.02, .008, d) + .22 * smoothstep(.07, 0., d)) * (.65 + .35 * sin(t * 19. + h * 90.)); }
void main(){
  // A fire that stands still (reduced motion) stands the same on both sides.
  float sx = fold > .5 ? .5 - abs(q.x - .5) : q.x, off = abs(q.x - .5) * 2., rim = smoothstep(1., .45, off), tall = .36 + .6 * high;
  // It burns behind the mold and follows its far edge, which lies higher in the middle (lift).
  float foot = q.y - lift * (.25 + sqrt(max(0., 1. - off * off * 1.1)));
  // Each colour has its own part of the fire, and they lick into each other.
  float at = clamp(q.x + (no(vec2(q.x * 3., q.y * 2.4 - t * .5)) - .5) * .34, 0., 1.) * 4.;
  vec3 c = at < 1. ? mix(hues[0], hues[1], at) : at < 2. ? mix(hues[1], hues[2], at - 1.) : at < 3. ? mix(hues[2], hues[3], at - 2.) : mix(hues[3], hues[4], at - 3.);
  float up = max(0., foot) / tall, wide = size.x / size.y / (1.185 * mix(tall, .8, .3)); vec2 p = vec2((sx - .5) * wide, up);
  float right = fold > .5 ? 0. : smoothstep(.42, .58, q.x), x = 0.;
  if (right < 1.) x += burn(t, p, 1.) * (1. - right);
  if (right > 0.) x += burn(t + 1.7, p, 2.) * right;
  // Towards the edges only what burns low is left.
  float gone = 1. - smoothstep(0., .85, rim * 1.4 - up * .5 + (no(vec2(q.x * 11., up * 5. - t * 2.2)) - .5) * .5), base = smoothstep(-.01, .05 + .13 * step(lift, .001), foot);
  x = max(0., x - gone * 1.1) * base;
  float back = max(0., burn(t * .8, vec2(p.x * .7, up * .82), 3.) - gone * 1.1) * base;
  // Cold where it tears off, the colour itself, and nearly white where it is hottest. A second fire burns darker behind it.
  vec3 deep = c * c * .16, o = mix(deep, c * .46, smoothstep(.03, .36, x)); o = mix(o, c, smoothstep(.32, .64, x)); o = mix(o, mix(c, vec3(1.), .82), smoothstep(.58, .96, x)); o *= smoothstep(0., .07, x);
  vec3 far = mix(deep, c * .42, smoothstep(.08, .8, back)) * smoothstep(0., .12, back); o += far * (1. - o);
  // Its light in the air, and what flies up out of it.
  o += c * (.12 + .03 * no(vec2(t * 2.3, 3.))) * rim * rim * smoothstep(1.25, 0., q.y / tall) * smoothstep(-.02, .2, foot);
  if (fold < .5) o += mix(c, vec3(1.), .6) * (spark(vec2(q.x * size.x / size.y, q.y), 0.) + spark(vec2(q.x * size.x / size.y, q.y), 1.)) * smoothstep(1., .4, foot / (tall + .1)) * smoothstep(.06, .3, foot) * rim;
  // What stands above it can be read.
  o *= mix(1., .3, smoothstep(.62, .94, q.y));
  gl_FragColor = vec4(min(o, vec3(1.)), clamp(max(o.r, max(o.g, o.b)), 0., 1.));
}`;

type Prog = { p: WebGLProgram; at: (n: string) => WebGLUniformLocation | null };
interface Gl { c: HTMLCanvasElement; gl: WebGLRenderingContext; metal: Prog; flames: Prog; maps: Partial<Record<Kind, WebGLTexture>> }
let g: Gl | null | undefined;
const MAPS: Record<Kind, string> = { mold: moldMap, card: cardMap, basin: basinMap, fire: film };
/** Cyan, the colour everything hot has here unless it is told otherwise. */
export const CYAN: Rgb = [0.05, 0.72, 0.93];

const SIDE = 1024;
const sharp = () => Math.min(2, devicePixelRatio || 1);
function make(): Gl | null {
  // One size for good: to change it costs a frame. No phone shows a mold with more points than this, and a power
  // of two is what every build of Safari's engine can copy (the one for Linux falls over any other).
  const c = document.createElement('canvas'); c.width = c.height = SIDE;
  const gl = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const prog = (src: string): Prog => {
    const p = gl.createProgram()!;
    for (const [kind, s] of [[gl.VERTEX_SHADER, 'attribute vec2 v; varying vec2 q; void main(){ q = v * .5 + .5; gl_Position = vec4(v, 0., 1.); }'], [gl.FRAGMENT_SHADER, src]] as const) { const h = gl.createShader(kind)!; gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); }
    gl.bindAttribLocation(p, 0, 'v'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || gl.getAttachedShaders(p)!.map((h) => gl.getShaderInfoLog(h)).join());
    const had = new Map<string, WebGLUniformLocation | null>();
    return { p, at: (n) => { if (!had.has(n)) had.set(n, gl.getUniformLocation(p, n)); return had.get(n)!; } };
  };
  try {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const it: Gl = { c, gl, metal: prog(METAL), flames: prog(FLAMES), maps: {} };
    // Taken away by the system (the app was long in the background): begun anew at the next picture.
    c.addEventListener('webglcontextlost', () => { g = undefined; fires.forEach((f) => (f.drawn = false)); }, { once: true });
    return it;
  } catch (e) { console.warn('No fire here:', e); return null; }
}
const loading = new Set<Kind>();
function mapOf(it: Gl, kind: Kind) {
  if (it.maps[kind]) return it.maps[kind];
  if (loading.has(kind)) return null;
  loading.add(kind);
  const img = new Image(); img.src = MAPS[kind];
  void img.decode().then(() => {
    const { gl } = it, x = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, img);
    for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    it.maps[kind] = x; wake();
  }).catch(() => undefined).finally(() => loading.delete(kind));
  return null;
}

/** `now` is how full or high it is, `hues` its colours, `t` its own time: one that was held goes on where it stood. */
interface Lit { el: HTMLCanvasElement; fire: Fire; seen: boolean; drawn: boolean; now: number[]; hues: number[]; t: number }
const fires = new Set<Lit>();
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const START = Math.random() * 60, /** The moment at which a fire that stands still looks best. */ STANDS = 2;

const five = (f: Fire) => { const own = f.hues?.length ? f.hues : [CYAN]; return Array.from({ length: 5 }, (_, i) => own[Math.round((i / 4) * (own.length - 1))]).flat(); };

function draw(f: Lit): boolean {
  g ??= g === undefined ? make() : null;
  if (!g) return true;
  const { fire, el } = f, { gl } = g, flames = fire.kind === 'fire', b = el.clientWidth, h = el.clientHeight;
  if (!b || !h) return false;
  // Flames are soft anyway: half the points of a phone are enough for them.
  const k = Math.min(flames ? Math.min(1.5, sharp()) : sharp(), g.c.width / b, g.c.height / h), W = Math.floor(b * k), H = Math.floor(h * k);
  const map = mapOf(g, fire.kind);
  if (!map) return false;
  if (el.width !== W || el.height !== H) { el.width = W; el.height = H; }
  const { p, at } = flames ? g.flames : g.metal;
  gl.viewport(0, 0, W, H); gl.useProgram(p); gl.bindTexture(gl.TEXTURE_2D, map); gl.uniform1f(at('t'), flames && still() ? STANDS : START + f.t); gl.uniform2f(at('size'), W, H);
  if (flames) {
    gl.uniform3fv(at('hues[0]'), f.hues); gl.uniform1f(at('high'), f.now[0]); gl.uniform1f(at('fold'), still() ? 1 : 0); gl.uniform1f(at('lift'), fire.lift ?? 0);
  } else {
    gl.uniform1f(at('kind'), fire.kind === 'mold' ? 0 : fire.kind === 'card' ? 1 : 2);
    gl.uniform4f(at('pour'), f.now[0], f.now[1], f.now[2], f.now[3]); gl.uniform1f(at('back'), f.now[4]);
    gl.uniform3fv(at('hue'), fire.hue ?? CYAN); gl.uniform3fv(at('backHue'), fire.backHue ?? CYAN);
  }
  gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  const x = el.getContext('2d');
  if (x) { x.globalCompositeOperation = 'copy'; x.drawImage(g.c, 0, g.c.height - H, W, H, 0, 0, W, H); }
  return true;
}

const aims = (f: Fire) => (f.kind === 'fire' ? [f.high ?? 0.5] : [...Array.from({ length: 4 }, (_, i) => Math.max(0, Math.min(1, f.pour?.[f.kind === 'basin' ? 0 : i] ?? 0))), f.back ?? 0]);
let frame = 0, last = 0, until = 0;
/** Holds the fire still for so long: what the finger moves goes first. */
export const calm = (ms: number) => { until = Math.max(until, performance.now() + ms); };
function turn(now: number) {
  frame = 0;
  if (document.hidden) return;
  const due = now - last > 30 && now > until, quiet = still(); let more = false;
  if (due) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    for (const f of fires) {
      if (!f.seen || ((quiet || f.fire.still) && f.drawn)) continue;
      // Metal is poured, it does not jump: channel after channel, each until it is full.
      const to = aims(f.fire); let room = f.fire.kind === 'fire' ? 0.6 * dt : 2.2 * dt;
      f.now = f.now.map((v, i) => { if (quiet || f.fire.still) return to[i]; const d = to[i] - v, s = Math.sign(d) * Math.min(Math.abs(d), Math.max(0, room) * (0.25 + Math.min(1, Math.abs(d) * 2.2))); if (i < 4) room -= Math.abs(s); return Math.abs(d) < 0.0008 ? to[i] : v + s; });
      if (f.fire.kind === 'fire') { const to = five(f.fire), k = quiet ? 1 : 1 - Math.exp(-dt * 4.5); f.hues = f.hues.map((v, i) => v + (to[i] - v) * k); }
      f.t += dt; f.drawn = draw(f) || f.drawn;
    }
  }
  for (const f of fires) if (f.seen && !(f.drawn && (quiet || f.fire.still))) more = true;
  if (more) frame = requestAnimationFrame(turn);
}
function wake() { if (!frame && fires.size) frame = requestAnimationFrame(turn); }
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', wake);
const eye = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((all) => { for (const e of all) for (const f of fires) if (f.el === e.target) f.seen = e.isIntersecting; wake(); }, { rootMargin: '40px' });

/** Lights a canvas. What comes back changes it (`set`) and puts it out (`out`). */
export function light(el: HTMLCanvasElement, fire: Fire, from?: number[]) {
  const f: Lit = { el, fire, seen: !eye, drawn: false, now: from ?? (fire.kind === 'fire' ? [0] : [0, 0, 0, 0, 0]), hues: five(fire), t: 0 };
  fires.add(f); eye?.observe(el); wake();
  return { set: (next: Fire) => { f.fire = next; f.drawn = false; wake(); }, out: () => { fires.delete(f); eye?.unobserve(el); } };
}
