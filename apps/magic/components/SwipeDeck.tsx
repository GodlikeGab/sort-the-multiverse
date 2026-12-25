import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { DECISION_META, type Card, type Decision } from '../api';
import { CardImage } from './CardModal';
import { TableTop } from './TableTop';
import { tick } from '../../../shared/boot';
import { play } from '../../../shared/sound';

const VEC: Record<Decision, { x: number; y: number }> = {
  keep: { x: 1, y: 0 },
  cut: { x: -1, y: 0 },
  maybe: { x: 0, y: -1 },
};
const THRESHOLD = 90; // px of drag needed to commit
const FLICK = 0.55, FLICK_PX = 38; // or a quick throw: px a millisecond, over at least this far
const LONG_PRESS_MS = 450;
const FLY_MS = 240;
/** Pictures already asked for since the app opened. */
const asked = new Set<string>();

export interface SwipeDeckHandle {
  /** Animate the top card away as if it was swiped (buttons, keyboard). */
  swipe: (d: Decision) => void;
  flip: () => void;
}

interface Props {
  cards: Card[]; // cards[0] is on top
  /** Cards waiting under the top one, for the thickness of the deck. */
  waiting: number;
  allowed: Decision[];
  onDecide: (card: Card, d: Decision) => void;
  onInfo: (card: Card) => void;
}

/** The table the deck lies on, behind it and behind the names of the piles: made once, a drag never draws it again. */
const TABLE = <div className="deck-room floor" aria-hidden><span className="deck-stack"><span className="swipe-stone"><TableTop /></span></span></div>;

const within = (v: number, max: number) => Math.max(-max, Math.min(max, v));
/** A card in the hand: it leans the way it is carried, and turns about the point it is held by. */
const held = (x: number, y: number, grip: number) => `perspective(1200px) translate3d(${x}px, ${y}px, 0) rotateX(${within(-y * 0.045, 9)}deg) rotateY(${within(x * 0.055, 13)}deg) rotate(${x * 0.05 * grip}deg)`;

/** Which way a card is going; down decides nothing. */
function directionOf(dx: number, dy: number): Decision | null {
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'keep' : 'cut';
  return dy < 0 ? 'maybe' : null;
}

export const SwipeDeck = forwardRef<SwipeDeckHandle, Props>(function SwipeDeck(
  { cards, waiting, allowed, onDecide, onInfo },
  ref,
) {
  const top = cards[0];
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [leaving, setLeaving] = useState<Decision | null>(null);
  const [flipped, setFlipped] = useState(false);
  const g = useRef({ x: 0, y: 0, active: false, moved: false, held: false, timer: 0, grip: 1, trail: [] as [number, number, number][] });
  const topId = top?.id;

  useEffect(() => {
    setFlipped(false);
    setDrag(null);
    setLeaving(null);
  }, [topId]);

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

  const fly = (d: Decision) => {
    if (!top || leaving || !allowed.includes(d)) return;
    setLeaving(d);
    // Sound and haptic the moment the card leaves the finger, not when it lands (owner: sounds felt late).
    tick();
    play(d === 'keep' ? 'toggle' : d === 'cut' ? 'remove' : 'tap');
    window.setTimeout(() => {
      // One batched update: the parent drops the card and the deck resets.
      onDecide(top, d);
      setLeaving(null);
      setDrag(null);
      setFlipped(false);
    }, FLY_MS);
  };
  const flip = () => top?.backImages && setFlipped((f) => !f);
  useImperativeHandle(ref, () => ({ swipe: fly, flip }));

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (leaving || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const s = g.current, box = e.currentTarget.getBoundingClientRect();
    // Held by its upper half it swings after the finger, by its foot the other way.
    const grip = within(0.9 - ((e.clientY - box.top) / box.height - 0.5) * 2.6, 1);
    Object.assign(s, { x: e.clientX, y: e.clientY, active: true, moved: false, held: false, grip: Math.max(-0.5, grip), trail: [[e.clientX, e.clientY, e.timeStamp]] });
    window.clearTimeout(s.timer);
    s.timer = window.setTimeout(() => {
      if (s.active && !s.moved) {
        s.held = true;
        onInfo(top);
      }
    }, LONG_PRESS_MS);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const s = g.current;
    if (!s.active || s.held) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.moved && Math.hypot(dx, dy) < 8) return;
    s.moved = true;
    window.clearTimeout(s.timer);
    s.trail = [...s.trail.filter((t) => e.timeStamp - t[2] < 90), [e.clientX, e.clientY, e.timeStamp]];
    setDrag({ x: dx, y: dy });
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const s = g.current;
    if (!s.active) return;
    s.active = false;
    window.clearTimeout(s.timer);
    if (s.held) return setDrag(null);
    if (!s.moved) {
      // Tap flips double-faced cards on touch screens; otherwise it opens the details.
      if (e.pointerType !== 'mouse' && top.backImages) flip();
      else onInfo(top);
      return;
    }
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    const d = directionOf(dx, dy), far = Math.hypot(dx, dy);
    // How fast the finger was still going that way when it let go: a throw counts early, a card on its way back does not.
    const [x0, y0, t0] = s.trail.find((t) => e.timeStamp - t[2] < 90) ?? [e.clientX, e.clientY, 0];
    const v = d ? ((e.clientX - x0) * VEC[d].x + (e.clientY - y0) * VEC[d].y) / Math.max(16, e.timeStamp - t0) : 0;
    if (d && allowed.includes(d) && ((far > THRESHOLD && v > -0.3) || (far > FLICK_PX && v > FLICK))) fly(d);
    else setDrag(null);
  };
  const cancel = () => {
    g.current.active = false;
    window.clearTimeout(g.current.timer);
    setDrag(null);
  };

  if (!top) return null;

  let style: CSSProperties;
  if (leaving) {
    const v = VEC[leaving];
    const x = (drag?.x ?? 0) + v.x * window.innerWidth * 1.1;
    const y = (drag?.y ?? 0) + v.y * window.innerHeight * 1.1;
    style = { transform: `perspective(1200px) translate3d(${x}px, ${y}px, 0) rotateX(${v.y * -9}deg) rotateY(${v.x * 13}deg) rotate(${v.x * 20 * g.current.grip}deg)`, transition: `transform ${FLY_MS}ms ease-in` };
  } else if (drag) {
    style = { transform: held(drag.x, drag.y, g.current.grip), '--n': within(drag.x / 170, 1).toFixed(3) } as CSSProperties;
  } else {
    style = { transform: held(0, 0, 0), transition: 'transform 0.38s cubic-bezier(0.2, 0.9, 0.3, 1.25)' };
  }

  const hint = leaving ?? (drag ? directionOf(drag.x, drag.y) : null);
  const strength = leaving ? 1 : drag ? Math.min(Math.hypot(drag.x, drag.y) / THRESHOLD, 1) : 0;

  // The card's own colours light the screen behind it; the edge you drag toward answers in its colour.
  const lit = (flipped ? top.backImages : null) ?? top.images;
  const glow = lit.large ?? lit.normal;
  const face = { '--s': strength } as CSSProperties;
  return (
    <>
      <span className="deck-aura" data-hint={strength > 0.3 ? hint ?? undefined : undefined} aria-hidden>{glow && <i key={glow} style={{ backgroundImage: `url("${glow}")` }} />}</span>
      {allowed.map((d) => <span key={d} className={`deck-edge ${d}`} aria-hidden style={{ opacity: hint === d ? strength : 0 }} />)}
      {TABLE}
      <div className="deck-room">
        <div className="deck-stack">
          <span className="pile" style={{ '--n': waiting < 1 ? 0 : Math.min(7, 1 + Math.floor(Math.log2(waiting))) } as CSSProperties} aria-hidden />
          {cards[1] && (
            <div key={cards[1].id} className={`swipe-card under ${leaving ? 'rising' : ''}`} style={leaving ? undefined : face}>
              <CardImage card={cards[1]} size="large" />
            </div>
          )}
          <div
            key={top.id}
            className={`swipe-card ${drag || leaving ? 'dragging' : ''}`}
            style={style}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={cancel}
            onContextMenu={(e) => e.preventDefault()}
          >
            {top.backImages
              ? <span className={`sc-turn ${flipped ? 'over' : ''}`}><span aria-hidden={flipped}><CardImage card={top} size="large" /></span><span aria-hidden={!flipped}><CardImage card={top} back size="large" /></span></span>
              : <CardImage card={top} size="large" />}
            {allowed.map((d) => (
              <span key={d} className={`seal ${d} ${hint === d && strength === 1 ? 'set' : ''}`} style={hint === d ? { ...face, opacity: Math.min(1, strength * 1.7) } : { opacity: 0 }}>
                <i aria-hidden />{DECISION_META[d].label}
              </span>
            ))}
            {top.note && <span className="note-tag"><i className="ink" data-ico="note" /><span>{top.note}</span></span>}
            {top.backImages && <span className="dfc-hint"><i className="ink" data-ico="refresh" aria-hidden />Tap to turn</span>}
            {top.isNew && <span className={`new-tag ${top.unbanned ? 'unbanned' : ''}`}>{top.unbanned ? 'Unbanned' : 'New'}</span>}
          </div>
        </div>
      </div>
    </>
  );
});
