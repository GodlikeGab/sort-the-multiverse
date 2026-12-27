import { useEffect, useLayoutEffect, useRef, type PointerEvent, type RefObject } from 'react';
import { follow, speed, trailOf, type Trail } from '../finger';
import { Stack } from './Deck';
import { STEP, TurnTable } from './TableTop';

export interface OnShelf { id: number | string; name: string; art: string | null; /** Cards it holds: how thick it is. */ n?: number; colors?: string[]; /** Marks of the table lit for it. */ lit?: number | null }

/** The decks stand round the table: the next one is this far round it, on its far rim. */
const ROUND = (62 * Math.PI) / 180;
/** The spring that brings a deck to the middle (per millisecond), and how long it is given. */
const PULL = 0.0145, REST = 560, FRAMES = 28;
/** From this speed on (decks a millisecond, about a third of a pixel) a finger that lets go has flicked. */
const FLICK = 0.0022;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
type Look = { transform?: string; opacity?: string };
type Part = [Element, (p: number) => Look];

/**
 * The projects as decks round the engraved table, which turns under the finger. There is no scrolling
 * in it: `p` is where the table stands, a whole number for each deck, and everything is drawn from it.
 * A finger that lets go always leaves it on its way to a whole number, so a deck cannot come to rest
 * beside the middle. On that way the browser moves things by itself (prepared frames, only `transform`
 * and `opacity`), so nothing the page does meanwhile can hold it up. `words` is what stands under the
 * decks: it is there only for the deck in the middle.
 */
export function Shelf({ label = 'Your projects', decks, at, setAt, behind, onOpen, words }: {
  label?: string; decks: OnShelf[]; at: number; setAt: (i: number) => void; behind: (string | null)[]; onOpen: (i: number) => void; words: RefObject<HTMLElement | null>;
}) {
  const root = useRef<HTMLDivElement>(null);
  const n = decks.length;
  const s = useRef({ p: at, shown: at, x: 0, step: 170, w: 180, size: 340, go: null as null | { from: number; v: number; to: number; t0: number; runs: Animation[]; swap: number; end: number }, finger: null as null | { id: number; x0: number; x: number; y: number; p: number; base: number; moved: boolean; trail: Trail }, dragged: false, wheel: 0, lock: 0 });
  const live = useRef({ n, setAt });
  live.current = { n, setAt };

  /** Everything that moves, and how it looks when the table stands at `p`. */
  const parts = (): Part[] => {
    const q = s.current, el = root.current!, out: Part[] = [];
    el.querySelectorAll<HTMLElement>('.shelf-item').forEach((item, i) => {
      const spot = (p: number) => {
        const d = Math.max(-2, Math.min(2, i - p)), a = Math.abs(d), back = 1 - Math.cos(d * ROUND);
        return { x: q.x * Math.sin(d * ROUND), y: -back * 0.17 * q.size, s: 1 / (1 + 1.5 * back), o: a < 1.1 ? 1 : Math.max(0, 1 - (a - 1.1) * 1.9), t: d * 26, dark: Math.min(0.62, a * 0.56) };
      };
      out.push([item, (p) => { const k = spot(p); return { transform: `translate3d(${k.x.toFixed(2)}px, ${k.y.toFixed(2)}px, 0) scale(${k.s.toFixed(4)})`, opacity: k.o.toFixed(3) }; }]);
      item.querySelectorAll('.dusk').forEach((b) => out.push([b, (p) => ({ opacity: spot(p).dark.toFixed(3) })]));
      item.querySelectorAll('.solid-body').forEach((b) => out.push([b, (p) => ({ transform: `translateZ(calc(var(--z) / -2)) rotateY(${spot(p).t.toFixed(2)}deg)` })]));
    });
    const cut = el.querySelector('.tt-cut');
    if (cut) out.push([cut, (p) => ({ transform: `rotate(${(p * STEP).toFixed(2)}deg)` })]);
    el.querySelectorAll<SVGElement>('.tt-own').forEach((own) => { const i = Number(own.dataset.i); out.push([own, (p) => ({ transform: `rotate(${((p - i) * STEP).toFixed(2)}deg)`, opacity: Math.max(0, 1 - 2 * Math.abs(p - i)).toFixed(3) })]); });
    return out;
  };
  const said = (p: number, whose: number) => Math.max(0, 1 - 2.3 * Math.abs(p - whose)).toFixed(3);

  const draw = (p: number) => {
    const q = s.current;
    q.p = p;
    for (const [el, look] of parts()) Object.assign((el as HTMLElement).style, look(p));
    root.current!.querySelectorAll<HTMLElement>('.shelf-item').forEach((el, i) => { el.style.zIndex = String(9 - Math.round(Math.abs(i - p) * 2)); el.style.visibility = Math.abs(i - p) < 1.66 ? '' : 'hidden'; });
    if (words.current) words.current.style.opacity = said(p, q.shown);
  };
  const show = (i: number) => { if (s.current.shown === i) return; s.current.shown = i; live.current.setAt(i); };

  /** Where the table is now, and how fast it turns, while it is on its way. */
  const path = (g: { from: number; v: number; to: number }, t: number) => { const c = g.from - g.to, k = g.v + PULL * c, e = Math.exp(-PULL * t); return [g.to + (c + k * t) * e, (k - PULL * (c + k * t)) * e] as const; };
  const stop = () => {
    const q = s.current, g = q.go;
    if (!g) return 0;
    const [p, v] = path(g, performance.now() - g.t0);
    clearTimeout(g.swap); clearTimeout(g.end);
    q.go = null;
    draw(p);
    g.runs.forEach((a) => a.cancel());
    return v;
  };
  const settle = (to: number, v = 0) => {
    stop();
    const q = s.current, from = q.p;
    if (still() || (Math.abs(from - to) < 0.001 && !v)) { show(to); draw(to); return; }
    const g = { from, v, to, t0: performance.now(), runs: [] as Animation[], swap: 0, end: 0 };
    const times = Array.from({ length: FRAMES + 1 }, (_, k) => (k * REST) / FRAMES);
    const ps = times.map((t, k) => (k === FRAMES ? to : path(g, t)[0]));
    // The words change over when the deck that had them is half away.
    const was = q.shown, half = was === to ? -1 : ps.findIndex((p) => Math.abs(p - was) >= 0.5), turn = half < 0 ? 0 : half;
    const how = { duration: REST, easing: 'linear' };
    const all = parts();
    draw(to);
    root.current!.querySelectorAll<HTMLElement>('.shelf-item').forEach((el, i) => { if (ps.some((p) => Math.abs(i - p) < 1.66)) el.style.visibility = ''; });
    g.runs = all.map(([el, look]) => el.animate(ps.map(look) as Keyframe[], how));
    if (words.current) {
      words.current.style.opacity = '1';
      g.runs.push(words.current.animate(ps.map((p, k) => ({ opacity: said(p, k < turn ? was : to) })), how));
    }
    if (was !== to) g.swap = window.setTimeout(() => show(to), times[turn]);
    g.end = window.setTimeout(() => { if (q.go === g) q.go = null; }, REST);
    q.go = g;
  };

  // Its measures, again when the screen changes; and wherever the page puts it, a deck is in the middle.
  useLayoutEffect(() => {
    const q = s.current, el = root.current!;
    const measure = () => {
      const item = el.querySelector<HTMLElement>('.shelf-item'), wide = el.clientWidth;
      q.w = item?.offsetWidth || 180; q.size = parseFloat(getComputedStyle(el).paddingBottom) / 0.4 || 340; // the table's own size, of which its foot is 0.4
      const side = Math.min(wide * 0.375, q.w * 1.12);
      q.x = side / Math.sin(ROUND); q.step = side * 1.16;
      if (!q.go && !q.finger) draw(Math.round(q.p));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);
  useLayoutEffect(() => {
    const q = s.current;
    if (q.finger?.moved || q.go) return;
    q.shown = at;
    draw(at);
  });
  useEffect(() => () => { const g = s.current.go; if (g) { clearTimeout(g.swap); clearTimeout(g.end); } }, []);
  // A trackpad: one push, one deck.
  useEffect(() => {
    const el = root.current!;
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      const q = s.current, now = performance.now();
      if (now - q.lock < 260) { q.lock = now; return; }
      q.wheel += e.deltaX;
      if (Math.abs(q.wheel) < 40) return;
      const to = Math.max(0, Math.min(live.current.n - 1, (q.go?.to ?? Math.round(q.p)) + Math.sign(q.wheel)));
      q.wheel = 0; q.lock = now;
      settle(to);
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const down = (e: PointerEvent) => {
    const q = s.current;
    q.dragged = false;
    if ((q.finger && !e.isPrimary) || e.button > 0) return; // a new first finger: the last one has gone, whether or not that was heard of
    const base = q.go?.to ?? Math.round(q.p);
    stop(); // caught where it is
    q.finger = { id: e.pointerId, x0: e.clientX, x: e.clientX, y: e.clientY, p: q.p, base, moved: false, trail: trailOf(e) };
  };
  const move = (e: PointerEvent) => {
    const q = s.current, f = q.finger;
    if (!f || e.pointerId !== f.id) return;
    if (e.pointerType === 'mouse' && e.type === 'pointermove' && !e.buttons) { q.finger = null; settle(f.base); return; } // let go outside
    if (!f.moved) {
      const dx = Math.abs(e.clientX - f.x), dy = Math.abs(e.clientY - f.y);
      if (dx < 6 || dx < dy) return; // not sideways: the page scrolls
      f.moved = q.dragged = true; f.x += Math.sign(e.clientX - f.x) * 6; // a quick finger is far already when this first comes
      try { root.current!.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ }
    }
    follow(f.trail, e);
    let p = f.p - (e.clientX - f.x) / q.step;
    p = Math.max(f.base - 1, Math.min(f.base + 1, p)); // one swipe, one deck at the most
    if (p < 0) p *= 0.34; else if (p > n - 1) p = n - 1 + (p - n + 1) * 0.34;
    const near = Math.max(0, Math.min(n - 1, Math.round(p)));
    if (near !== q.shown) show(near);
    draw(p);
  };
  const up = (e: PointerEvent) => {
    const q = s.current, f = q.finger;
    if (!f || e.pointerId !== f.id) return;
    if (e.type === 'pointerup') move(e); // a quick swipe can end before the page has seen it move
    q.finger = null;
    if (!f.moved || e.type === 'pointercancel') { settle(f.moved ? Math.max(0, Math.min(n - 1, Math.round(q.p))) : f.base); return; }
    const v = Math.max(-0.012, Math.min(0.012, -speed(f.trail, e, 90)[0] / q.step)); // decks a millisecond
    // A flick is one deck on from where the table was heading, however far it had come, unless it takes back the finger's own way. Without one: where the push would leave it.
    const to = Math.abs(v) > FLICK ? f.base + (v * (f.x0 - e.clientX) > 0 ? Math.sign(v) : 0) : Math.round(q.p + v * 170);
    settle(Math.max(0, f.base - 1, Math.min(n - 1, f.base + 1, to)), v);
  };

  return (
    <>
      <div className="on-table recede shelf" ref={root} role="group" aria-label={label} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onClickCapture={(e) => { if (s.current.dragged) { s.current.dragged = false; e.preventDefault(); e.stopPropagation(); } }}
        onKeyDown={(e) => { const by = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (by && at + by >= 0 && at + by < n) { e.preventDefault(); settle(at + by); root.current?.querySelectorAll<HTMLElement>('.shelf-item')[at + by]?.focus({ preventScroll: true }); } }}>
        <TurnTable near={at} decks={decks.map((d) => ({ key: d.id, colors: d.colors, lit: d.lit }))} />
        <div className="shelf-row">
          {decks.map((d, i) => (
            <button key={d.id} type="button" className={`shelf-item ${i === at ? 'on' : ''}`} aria-label={i === at ? `Open ${d.name}` : `Show ${d.name}`} onClick={() => (i === at ? onOpen(i) : settle(i))}>
              <Stack art={d.art} behind={i === at ? behind : []} n={d.n} dusk />
            </button>
          ))}
        </div>
      </div>
      {n > 1 && <div className="flick-dots">{decks.map((d, i) => <button key={d.id} type="button" className={i === at ? 'on' : ''} aria-label={`Show ${d.name}`} onClick={() => settle(i)}><i /></button>)}</div>}
    </>
  );
}
