import type { Decision } from './api';
import { STEP } from './components/TableTop';

/**
 * What the stone answers to a card swiped (owner, December 27, 2026: "a little animation whenever I swipe a
 * card, since it's sitting on a stone. If it could rotate to the next card … something to do with a forge"):
 * it turns on by a step, the way the card went, and as the next card comes to rest it is struck: it gives
 * a little, its marks glow like iron and sparks jump from the foot of the card. The same for every decision.
 * Only moves, turns and fades, in frames prepared beforehand, so that nothing here can make a card stutter.
 */
export const SPARKS = 10;
/** Where the stone has got to, in degrees: it goes on from there, also when cards follow quickly. */
let at = 0, from = 0, way = 1;
const running = new Map<Element, Animation>();
/** One movement at a time for each thing: the next takes over from where the last one is. */
function go(el: Element | null | undefined, frames: Keyframe[], how: KeyframeAnimationOptions) {
  if (!el) return;
  running.get(el)?.cancel();
  const a = el.animate(frames, how);
  running.set(el, a);
  a.onfinish = () => { if (running.get(el) === a) running.delete(el); };
}

/** The stone turns with a card: `back` for one that returns. `room` is the page of the pile. */
export function turnStone(room: Element | null | undefined, d: Decision, back = false) {
  const cut = room?.querySelector<HTMLElement>('.swipe-stone .tt-cut');
  if (!cut || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // Its front goes along with the card; one thrown to the back lets it run on as it did.
  if (d !== 'maybe') way = d === 'keep' ? -1 : 1;
  // How far the last turn has come is reckoned, not read from the page: reading it would make the page lay itself out in the middle of a throw.
  const part = running.get(cut)?.effect?.getComputedTiming().progress ?? 1;
  from += (at - from) * part;
  at += STEP * way * (back ? -1 : 1);
  cut.style.transform = `rotate(${at}deg)`;
  go(cut, [{ transform: `rotate(${from.toFixed(2)}deg)` }, { transform: `rotate(${at + way * (back ? -1 : 1) * 0.9}deg)`, offset: 0.8 }, { transform: `rotate(${at}deg)` }], { duration: 620, easing: 'cubic-bezier(0.22, 0.7, 0.25, 1)' });
}

const some = (a: number, b: number) => a + Math.random() * (b - a);
/** The blow, once the next card lies free. */
let blow = 0;
export function strike(room: Element | null | undefined, wait: number) {
  window.clearTimeout(blow);
  // Begun only then: the flight of the card has the first moments for itself.
  blow = window.setTimeout(() => { if (room?.isConnected) hit(room); }, wait);
}
function hit(room: Element) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  go(room.querySelector('.swipe-stone'), [{ transform: 'translate3d(0, 0, 0)' }, { transform: 'translate3d(0, 6px, 0)', offset: 0.22, easing: 'cubic-bezier(0.3, 0, 0.3, 1)' }, { transform: 'translate3d(0, -1px, 0)', offset: 0.7 }, { transform: 'translate3d(0, 0, 0)' }], { duration: 340 });
  go(room.querySelector('.tt-hot'), [{ opacity: 0 }, { opacity: 1, offset: 0.1, easing: 'cubic-bezier(0.3, 0, 0.6, 1)' }, { opacity: 0 }], { duration: 900 });
  go(room.querySelector('.struck'), [{ opacity: 0, transform: 'scale(0.5, 0.5)' }, { opacity: 1, transform: 'scale(1, 1)', offset: 0.16 }, { opacity: 0, transform: 'scale(1.12, 0.8)' }], { duration: 420 });
  const wide = room.clientWidth;
  room.querySelectorAll('.sparks > i').forEach((el, i) => {
    const side = i % 2 ? 1 : -1, x = side * some(0.04, 0.4) * wide, over = side * some(26, 96), high = some(34, 104), size = some(0.6, 1.15);
    const lean = (dx: number, dy: number) => `rotate(${((Math.atan2(dy, dx) * 180) / Math.PI).toFixed(0)}deg)`;
    go(el, [
      { opacity: 0, transform: `translate3d(${x.toFixed(0)}px, 0, 0) ${lean(over, -high * 2)} scale(${(size * 0.4).toFixed(2)})` },
      { opacity: 1, offset: 0.08 },
      { opacity: 1, transform: `translate3d(${(x + over * 0.62).toFixed(0)}px, ${(-high).toFixed(0)}px, 0) ${lean(over, -high * 0.25)} scale(${size.toFixed(2)})`, offset: 0.46, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
      { opacity: 0, transform: `translate3d(${(x + over).toFixed(0)}px, ${(-high * 0.3).toFixed(0)}px, 0) ${lean(over * 0.5, high)} scale(${(size * 0.5).toFixed(2)})` },
    ], { duration: some(380, 640), delay: some(0, 40), easing: 'cubic-bezier(0.1, 0.6, 0.4, 1)' });
  });
}
