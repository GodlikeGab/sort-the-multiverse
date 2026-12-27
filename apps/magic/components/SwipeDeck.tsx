import { forwardRef, memo, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { flushSync } from 'react-dom';
import { DECISION_META, type Card, type Decision } from '../api';
import { follow, speed, trailOf, type Trail } from '../finger';
import { CardImage } from './CardModal';
import { cloudOf, Glow } from './Glow';
import { Marks, StruckTable } from './TableTop';
import { SPARKS, strike, turnStone } from '../forge';
import { tick } from '../../../shared/boot';
import { play } from '../../../shared/sound';

/**
 * The pile you swipe. How it stays smooth on an iPhone (measured in Safari's engine, December 2026):
 * a card is drawn once, and from then on only moved, turned and faded, which the graphics chip does alone.
 * So a finger's movement goes straight to the elements (`draw`), never through React, and changes nothing
 * but `transform` and `opacity`, each on an element with a layer of its own (`will-change` in look.css).
 * Anything else that changes with the finger, a filter, a shadow, a background, `--s`, brings the stutter back.
 */
const WAYS: Decision[] = ['cut', 'maybe', 'keep'];
const THRESHOLD = 90; // px of drag needed to commit
const FLICK = 0.55, FLICK_PX = 38; // or a quick throw: px a millisecond, over at least this far
const LONG_PRESS_MS = 450;
/** The next card lies this far down and this much smaller, and this dark, until the one on it is lifted. */
const UNDER = 3, SMALLER = 0.016, DUSK = 0.6;
/** Pictures already asked for since the app opened. */
const asked = new Set<string>();

export interface SwipeDeckHandle {
  /** Animate the top card away as if it was swiped (buttons, keyboard). */
  swipe: (d: Decision) => void;
  flip: () => void;
  /** Hand over at once what was decided a moment ago. */
  settle: () => void;
}

interface Props {
  cards: Card[]; // cards[0] is on top
  /** Cards waiting under the top one, for the thickness of the deck. */
  waiting: number;
  allowed: Decision[];
  /** A card that comes back: it returns from the side it left by. */
  back?: { id: string; from: Decision; n: number } | null;
  onDecide: (card: Card, d: Decision) => void;
  onInfo: (card: Card) => void;
}

/** The table the deck lies on, behind it and behind the names of the piles: made once. */
const TABLE = <div className="deck-room floor" aria-hidden><span className="deck-stack"><span className="swipe-stone"><StruckTable /></span></span></div>;
/** The sparks of the blow, over the foot of the pile: made once, and thrown anew each time. */
const FIRE = <span className="sparks" aria-hidden><b className="struck" />{Array.from({ length: SPARKS }, (_, i) => <i key={i} />)}</span>;

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const within = (v: number, max: number) => Math.max(-max, Math.min(max, v));
/** A card in the hand: it leans the way it is carried, and turns about the point it is held by. (The stack gives the perspective.) */
const held = (x: number, y: number, grip: number) => `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotateX(${within(-y * 0.045, 9).toFixed(2)}deg) rotateY(${within(x * 0.055, 13).toFixed(2)}deg) rotate(${(x * 0.05 * grip).toFixed(2)}deg)`;

/** Which way a card is going; down decides nothing. */
function directionOf(dx: number, dy: number): Decision | null {
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'keep' : 'cut';
  return dy < 0 ? 'maybe' : null;
}

/**
 * The way out for a card let go at `x`, `y` with the finger's own speed: it goes on as fast as it was
 * thrown and in the direction it was thrown, and one that was only let go gathers speed.
 */
function throwOf(d: Decision, x: number, y: number, vx: number, vy: number) {
  const v = Math.max(0, d === 'maybe' ? -vy : d === 'keep' ? vx : -vx);
  const far = d === 'maybe' ? innerHeight * 0.95 + y : innerWidth * 1.14 + (d === 'keep' ? -x : x);
  const ms = Math.max(180, Math.min(290, (far / Math.max(v, 1.7)) * 1.12));
  const start = Math.min(1.5, (v * ms) / far); // against the average speed
  return {
    x: d === 'maybe' ? x + within(vx * ms * 0.7, 140) : d === 'keep' ? x + far : x - far,
    y: d === 'maybe' ? y - far : y + within(vy * ms * 0.7, 180),
    ms, easing: `cubic-bezier(0.3, ${(0.3 * start).toFixed(3)}, 0.8, ${(0.52 + 0.22 * Math.min(1, start)).toFixed(3)})`,
  };
}

/** One card of the pile. `at`: 0 on top, 1 the next, 2 lies ready under it, null on its way out. */
const PileCard = memo(function PileCard({ card, at, turned }: { card: Card; at: number | null; turned: boolean }) {
  return (
    <div className="swipe-card" data-at={at ?? 'gone'} aria-hidden={at !== 0}>
      {card.backImages
        ? <span className={`sc-turn ${turned ? 'over' : ''}`}><span aria-hidden={turned}><CardImage card={card} size="large" /></span><span aria-hidden={!turned}><CardImage card={card} back size="large" /></span></span>
        : <CardImage card={card} size="large" />}
      {card.note && <span className="note-tag"><i className="ink" data-ico="note" /><span>{card.note}</span></span>}
      {card.backImages && <span className="dfc-hint"><i className="ink" data-ico="refresh" aria-hidden />Tap to turn</span>}
      {card.isNew && <span className={`new-tag ${card.unbanned ? 'unbanned' : ''}`}>{card.unbanned ? 'Unbanned' : 'New'}</span>}
      <i className="sc-dusk" aria-hidden />
    </div>
  );
});

/** What a card says as it is carried: the ring of the table, small, whose marks light up until it counts. */
const Seal = ({ d }: { d: Decision }) => (
  <span className={`seal ${d}`}>
    <span className="seal-stone"><Marks p={0} n={44} thick={7} /></span>
    <span className="seal-lit"><span><Marks p={1} n={44} thick={7} /></span></span>
    <i className="seal-sign" /><b className="seal-set"><Marks p={1} n={44} thick={7} /></b>
    <em>{DECISION_META[d].label}</em>
  </span>
);

export const SwipeDeck = forwardRef<SwipeDeckHandle, Props>(function SwipeDeck({ cards, waiting, allowed, back, onDecide, onInfo }, ref) {
  // Cards on their way out: the page is told at once, but they are still seen for a moment.
  const [leaving, setLeaving] = useState<{ card: Card; turned: boolean }[]>([]);
  const [turned, setTurned] = useState<string | null>(null);
  const gone = new Set(leaving.map((f) => f.card.id));
  const pile = cards.filter((c) => !gone.has(c.id));
  const top = pile[0] as Card | undefined;
  const topId = top?.id;
  const over = turned != null && turned === topId;

  const stack = useRef<HTMLDivElement>(null);
  const g = useRef({ on: false, id: 0, moved: false, held: false, timer: 0, grip: 1, x0: 0, y0: 0, px: 0, py: 0, hint: null as Decision | null, set: false, lit: false, trips: 0, trail: [] as Trail, parts: null as Parts | null });
  const told = useRef<(() => void)[]>([]); // decisions the page still has to hear of
  const now = useRef({ onDecide, onInfo });
  now.current = { onDecide, onInfo };

  // The pictures of every card waiting, fetched ahead: the next one is instant, and a stretch
  // without a connection does not stop you.
  useEffect(() => {
    for (const c of cards.slice(1)) {
      const src = c.images.large ?? c.images.normal;
      if (!src || asked.has(src)) continue;
      asked.add(src);
      new Image().src = src;
    }
  }, [cards]);

  // The light of the next card, made ready while no finger is on the pile.
  const nextSrc = pile[1] && (pile[1].images.large ?? pile[1].images.normal);
  useEffect(() => {
    if (!nextSrc) return;
    let timer = 0;
    const make = () => { if (g.current.on) timer = window.setTimeout(make, 300); else void cloudOf(nextSrc); };
    timer = window.setTimeout(make, 420);
    return () => window.clearTimeout(timer);
  }, [nextSrc]);

  const tell = () => { for (const f of told.current.splice(0)) f(); };
  // Leaving the page, or the app, a moment after a swipe never loses it.
  useEffect(() => {
    document.addEventListener('visibilitychange', tell);
    return () => { document.removeEventListener('visibilitychange', tell); window.clearTimeout(g.current.timer); tell(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A card that comes back does so from the side it left by.
  useLayoutEffect(() => {
    if (!back || back.id !== topId || still()) return;
    const el = stack.current?.querySelector<HTMLElement>('[data-at="0"]');
    turnStone(stack.current?.closest('.stage'), back.from, true);
    const x = back.from === 'keep' ? innerWidth : back.from === 'cut' ? -innerWidth : 0, y = back.from === 'maybe' ? -innerHeight * 0.8 : 0;
    el?.animate([{ transform: held(x, y, 0.8) }, { transform: held(0, 0, 0) }], { duration: 440, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.04)' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [back?.n]);

  /** Everything a finger moves, looked up once when it comes down. */
  const lift = (): Parts | null => {
    const s = stack.current, stage = s?.closest<HTMLElement>('.stage');
    const el = s?.querySelector<HTMLElement>('[data-at="0"]');
    if (!s || !stage || !el) return null;
    const find = (q: string) => stage.querySelector<HTMLElement>(q)!;
    return {
      page: stage.parentElement!, el, over: find('.sc-over'), gloss: find('.gloss'), shine: find('.gloss > i'),
      next: stage.querySelector<HTMLElement>('[data-at="1"]'), dusk: stage.querySelector<HTMLElement>('[data-at="1"] > .sc-dusk'),
      ways: Object.fromEntries(WAYS.filter((d) => allowed.includes(d)).map((d) => [d, { edge: find(`.deck-edge.${d}`), seal: find(`.seal.${d}`), lit: find(`.seal.${d} > .seal-lit`), ring: find(`.seal.${d} > .seal-lit > span`) }])),
    };
  };

  /** The card where the finger has it, and all that answers to it. Only transforms and opacities: see above. */
  const draw = (p: Parts, x: number, y: number) => {
    const s = g.current, far = Math.hypot(x, y), k = Math.min(far / THRESHOLD, 1), way = directionOf(x, y);
    const d = way && p.ways[way] && far > 3 ? way : null;
    p.el.style.transform = p.over.style.transform = held(x, y, s.grip);
    p.gloss.style.opacity = Math.min(1, far / 40).toFixed(3);
    p.shine.style.transform = `translate3d(${(within(x / 170, 1) * 134).toFixed(1)}%, 0, 0) scale(4)`;
    if (p.next) p.next.style.transform = `translate3d(0, ${(UNDER * (1 - k)).toFixed(2)}px, 0) scale(${(1 - SMALLER * (1 - k)).toFixed(4)})`;
    if (p.dusk) p.dusk.style.opacity = (DUSK * (1 - k)).toFixed(3);
    if (s.hint && s.hint !== d) { const w = p.ways[s.hint]!; w.edge.style.opacity = w.seal.style.opacity = '0'; w.seal.classList.remove('set'); s.set = false; }
    s.hint = d;
    if (d) {
      const w = p.ways[d]!, up = (1 - k) * 100;
      w.edge.style.opacity = k.toFixed(3);
      w.seal.style.opacity = Math.min(1, k * 1.7).toFixed(3);
      w.seal.style.transform = `translate(-50%, -50%) scale(${(0.7 + k * 0.3).toFixed(4)})`;
      w.lit.style.transform = `translate3d(0, ${up.toFixed(1)}%, 0)`;
      w.ring.style.transform = `translate3d(0, ${(-up).toFixed(1)}%, 0)`;
      if ((k === 1) !== s.set) { s.set = k === 1; w.seal.classList.toggle('set', s.set); }
    }
    const lit = k > 0.3 ? d : null;
    if ((lit != null) !== s.lit || (lit && p.page.dataset.hint !== lit)) { s.lit = lit != null; if (lit) p.page.dataset.hint = lit; else delete p.page.dataset.hint; }
  };

  /** Lets go of everything but the card itself: the styles of look.css take over, and what moved glides back. */
  const release = (p: Parts) => {
    delete p.page.dataset.held;
    delete p.page.dataset.hint;
    p.next?.style.removeProperty('transform');
    p.dusk?.style.removeProperty('opacity');
    p.gloss.style.removeProperty('opacity');
    for (const w of Object.values(p.ways)) w.edge.style.removeProperty('opacity');
    g.current.lit = false;
  };
  const unseal = (p: Parts) => {
    for (const w of Object.values(p.ways)) { w.seal.style.removeProperty('opacity'); w.seal.classList.remove('set'); }
    p.over.style.removeProperty('transform');
    Object.assign(g.current, { hint: null, set: false });
  };
  const rest = (p: Parts) => { release(p); p.el.style.removeProperty('transform'); unseal(p); };

  const fly = (d: Decision, p = lift(), x = 0, y = 0, vx = 0, vy = 0) => {
    if (!top || !p || !allowed.includes(d)) return;
    const s = g.current, card = top, w = p.ways[d]!, last = pile.length < 2, calm = still(), mine = ++s.trips;
    // Sound and haptic the moment the card leaves the finger, not when it lands (owner: sounds felt late).
    tick();
    play(d === 'keep' ? 'toggle' : d === 'cut' ? 'remove' : 'tap');
    const to = throwOf(d, x, y, vx, vy), was = getComputedStyle(p.el).transform, seal = { opacity: getComputedStyle(w.seal).opacity, transform: w.seal.style.transform || getComputedStyle(w.seal).transform };
    p.over.classList.add('away'); // what lies over the card goes with it, and is back at once when it has gone
    for (const a of p.over.getAnimations()) a.cancel();
    release(p);
    for (const o of WAYS) if (o !== d && p.ways[o]) p.ways[o]!.seal.style.opacity = '0';
    // Its seal goes with it, whole.
    w.seal.style.transform = 'translate(-50%, -50%) scale(1)';
    w.seal.style.opacity = '1';
    w.lit.style.transform = w.ring.style.transform = 'none';
    w.seal.classList.add('set');
    w.seal.animate([seal, { opacity: 1, transform: 'translate(-50%, -50%) scale(1)' }], { duration: 110 });
    const way: Keyframe[] = calm ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: p.el.style.transform || (was === 'none' ? held(0, 0, 0) : was) }, { transform: held(to.x, to.y, s.grip) }];
    const how: KeyframeAnimationOptions = { duration: calm ? 130 : to.ms, easing: calm ? 'linear' : to.easing, fill: 'forwards' };
    const trip = p.el.animate(way, how), along = p.over.animate(way, how);
    setLeaving((l) => [...l, { card, turned: over }]);
    // The stone goes round with it, and is struck when the next card lies free.
    const stage = s.on ? null : stack.current?.closest('.stage');
    turnStone(stage, d);
    if (!last) strike(stage, Math.round(to.ms * 0.62));
    // The page hears of it once the card is under way: its work then falls in the flight, which the
    // graphics chip draws alone, and never in the next drag. The last card is seen out first.
    told.current.push(() => now.current.onDecide(card, d));
    if (!last) requestAnimationFrame(() => window.setTimeout(tell, 0));
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      tell();
      if (mine === s.trips && !s.on) {
        unseal(p);
        along.cancel();
        // The seal is gone with its card: that stands before anything may glide again, or it would fade out over the next one.
        for (const o of Object.values(p.ways)) void getComputedStyle(o.seal).opacity;
        void getComputedStyle(p.over).transform;
        p.over.classList.remove('away');
      }
      flushSync(() => setLeaving((l) => l.filter((f) => f.card !== card)));
      // Undone while it was still going, it stands on the pile again: it glides back to its place.
      p.el.style.removeProperty('transform');
      trip.cancel();
    };
    trip.onfinish = end;
    window.setTimeout(end, Number(how.duration) + 160);
  };
  const flip = () => top?.backImages && setTurned(over ? null : top.id);
  useImperativeHandle(ref, () => ({ swipe: (d: Decision) => { if (!g.current.on) fly(d); }, flip, settle: tell }));

  const down = (e: PointerEvent<HTMLDivElement>) => {
    const s = g.current;
    // A second finger does nothing; a new first one means the last has gone, whether or not that was heard of.
    if ((s.on && !e.isPrimary) || !top || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const p = lift();
    if (!p) return;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ }
    const box = e.currentTarget.getBoundingClientRect();
    // A card still on its way back is caught where it is.
    const at = new DOMMatrixReadOnly(getComputedStyle(p.el).transform);
    p.page.dataset.held = '';
    for (const a of [...p.over.getAnimations(), ...p.el.getAnimations()]) a.cancel();
    p.over.classList.remove('away');
    unseal(p);
    // Held by its upper half it swings after the finger, by its foot the other way.
    const grip = Math.max(-0.5, within(0.9 - ((e.clientY - box.top) / box.height - 0.5) * 2.6, 1));
    Object.assign(s, { on: true, id: e.pointerId, moved: false, held: false, grip, x0: e.clientX - at.m41, y0: e.clientY - at.m42, px: e.clientX, py: e.clientY, trail: trailOf(e), parts: p });
    draw(p, at.m41, at.m42);
    window.clearTimeout(s.timer);
    s.timer = window.setTimeout(() => {
      if (!s.on || s.moved) return;
      s.held = true;
      rest(p);
      now.current.onInfo(top);
    }, LONG_PRESS_MS);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const s = g.current;
    if (!s.on || s.held || !s.parts || e.pointerId !== s.id) return;
    if (!s.moved && Math.hypot(e.clientX - s.px, e.clientY - s.py) >= 8) { s.moved = true; window.clearTimeout(s.timer); }
    follow(s.trail, e);
    draw(s.parts, e.clientX - s.x0, e.clientY - s.y0);
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const s = g.current, p = s.parts;
    if (!s.on || e.pointerId !== s.id) return;
    move(e); // where it let go counts too: a quick throw can end before the page has seen it move
    s.on = false; s.parts = null;
    window.clearTimeout(s.timer);
    if (s.held || !p) return;
    if (!s.moved) {
      rest(p);
      // Tap flips double-faced cards on touch screens; otherwise it opens the details.
      if (e.pointerType !== 'mouse' && top?.backImages) flip();
      else if (top) onInfo(top);
      return;
    }
    const dx = e.clientX - s.x0, dy = e.clientY - s.y0;
    const d = directionOf(dx, dy), far = Math.hypot(dx, dy);
    // How fast the finger was still going when it let go: a throw counts early, a card on its way back does not.
    const [ax, ay] = speed(s.trail, e, 90), v = d === 'keep' ? ax : d === 'cut' ? -ax : d ? -ay : 0;
    const [vx, vy] = speed(s.trail, e, 50);
    if (d && allowed.includes(d) && ((far > THRESHOLD && v > -0.3) || (far > FLICK_PX && v > FLICK))) fly(d, p, dx, dy, vx, vy);
    else rest(p);
  };
  const cancel = () => {
    const s = g.current, p = s.parts;
    if (!s.on) return;
    s.on = false; s.parts = null;
    window.clearTimeout(s.timer);
    if (p && !s.held) rest(p);
  };

  if (!top && !leaving.length) return null;
  // The card's own colours light the screen behind it; the edge you drag toward answers in its colour.
  const lit = top && ((over ? top.backImages : null) ?? top.images);
  const shown = [...pile.slice(0, 3).map((card, at) => ({ card, at: at as number | null, turned: at === 0 && over })).reverse(), ...leaving.map((f) => ({ card: f.card, at: null, turned: f.turned }))];
  return (
    <>
      {lit && <Glow className="deck-aura" round src={lit.large ?? lit.normal} />}
      {WAYS.map((d) => <i key={d} className={`deck-edge ${d}`} aria-hidden />)}
      {TABLE}
      <div className="deck-room">
        <div
          ref={stack}
          className="deck-stack live"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
          onContextMenu={(e) => e.preventDefault()}
        >
          <span className="pile" style={{ '--n': waiting < 1 ? 0 : Math.min(7, 1 + Math.floor(Math.log2(waiting))) } as CSSProperties} aria-hidden />
          {shown.map((f) => <PileCard key={f.card.id} {...f} />)}
          <span className="sc-over" aria-hidden>
            <i className="cast" />
            <span className="gloss"><i /></span>
            {WAYS.map((d) => <Seal key={d} d={d} />)}
          </span>
          {FIRE}
        </div>
      </div>
    </>
  );
});

interface Way { edge: HTMLElement; seal: HTMLElement; lit: HTMLElement; ring: HTMLElement }
interface Parts { page: HTMLElement; el: HTMLElement; over: HTMLElement; gloss: HTMLElement; shine: HTMLElement; next: HTMLElement | null; dusk: HTMLElement | null; ways: Partial<Record<Decision, Way>> }
