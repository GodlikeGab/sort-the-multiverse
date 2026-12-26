/** Where a finger has been: x, y and when, for at least the last tenth of a second. */
export type Trail = [number, number, number][];
type At = Pick<PointerEvent, 'clientX' | 'clientY' | 'timeStamp'>;

export const trailOf = (e: At): Trail => [[e.clientX, e.clientY, e.timeStamp]];
export function follow(trail: Trail, e: At) {
  trail.push([e.clientX, e.clientY, e.timeStamp]);
  while (trail.length > 2 && e.timeStamp - trail[1][2] > 100) trail.shift();
}

/**
 * How fast it was going when it let go, across and down, in pixels a millisecond over its last `over`
 * of them. A page that is busy hands over few points, so where it was just before that counts too:
 * without it a quick throw over a busy moment had no speed, and was lost.
 */
export function speed(trail: Trail, e: At, over: number): readonly [number, number] {
  let from = trail[0];
  for (const q of trail) if (e.timeStamp - q[2] >= over) from = q;
  const [x, y, t] = from, ms = Math.max(16, e.timeStamp - t);
  return [(e.clientX - x) / ms, (e.clientY - y) / ms];
}
