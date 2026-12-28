import type { Decision } from './api';
import { ring } from './ring';

/**
 * What the forge answers to a card swiped (owner, December 27, 2026: "a little animation whenever I
 * swipe a card … something to do with, again, a forge"): a blow of the hammer. It is heard as the card leaves the
 * finger, sparks in the colour of what was decided jump from the foot of the pile, the metal in the mold
 * flares up and the whole gives a little. Only moves, turns and fades, in frames prepared beforehand, so
 * that nothing here can make a card stutter.
 */
export const SPARKS = 12;
const running = new Map<Element, Animation>();
/** One movement at a time for each thing: the next takes over from where the last one is. */
function go(el: Element | null | undefined, frames: Keyframe[], how: KeyframeAnimationOptions) {
  if (!el) return;
  running.get(el)?.cancel();
  const a = el.animate(frames, how);
  running.set(el, a);
  a.onfinish = () => { if (running.get(el) === a) running.delete(el); };
}

const some = (a: number, b: number) => a + Math.random() * (b - a);
let blow = 0;
/** The blow for a card that leaves: heard at once, seen a moment later, when its flight has begun. */
export function strike(room: Element | null | undefined, d: Decision) {
  ring(d);
  window.clearTimeout(blow);
  if (room) blow = window.setTimeout(() => { if (room.isConnected) hit(room, d); }, 50);
}
function hit(room: Element, d: Decision) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const el of room.querySelectorAll<HTMLElement>('.sparks, .swipe-stone')) el.dataset.d = d;
  go(room.querySelector('.swipe-stone'), [{ transform: 'translate3d(0, 0, 0)' }, { transform: 'translate3d(0, 6px, 0)', offset: 0.22, easing: 'cubic-bezier(0.3, 0, 0.3, 1)' }, { transform: 'translate3d(0, -1px, 0)', offset: 0.7 }, { transform: 'translate3d(0, 0, 0)' }], { duration: 340 });
  go(room.querySelector('.flare'), [{ opacity: 0 }, { opacity: 1, offset: 0.1, easing: 'cubic-bezier(0.3, 0, 0.6, 1)' }, { opacity: 0 }], { duration: 900 });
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
