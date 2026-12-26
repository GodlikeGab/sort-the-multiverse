/** A finger's speed when it lets go: what makes a throw a throw. */
import assert from 'node:assert/strict';
import { test } from '../../../shared/tests/phone';
import { follow, speed, trailOf } from '../finger';

const at = (x: number, timeStamp: number, y = 0) => ({ clientX: x, clientY: y, timeStamp });
const run = (points: [number, number][], end: [number, number], over = 90) => {
  const trail = trailOf(at(...points[0]));
  for (const p of points.slice(1)) follow(trail, at(...p));
  assert.ok(trail.length < 20, `a long trail: ${trail.length}`);
  return speed(trail, at(...end), over)[0];
};
const every = (ms: number, n: number, px: number): [number, number][] => Array.from({ length: n }, (_, i) => [i * px, i * ms]);

test('a finger’s speed is that of its last moments, on a slow page and a fast one', () => {
  assert.ok(Math.abs(run(every(8, 60, 8), [480, 480]) - 1) < 0.02, 'steady, 120 a second');
  assert.ok(Math.abs(run(every(16, 30, 16), [480, 480]) - 1) < 0.02, 'steady, 60 a second');
  assert.ok(run([[0, 0], [90, 100]], [90, 105]) > 0.8, 'a busy page that saw it move only once');
  assert.ok(run([[0, 0]], [90, 60]) > 1.4, 'and one that never did');
  assert.ok(run([[0, 0], [90, 2]], [90, 3]) < 6, 'never faster than a frame allows');
});

test('a card held still, or brought back, is not thrown', () => {
  assert.equal(run([...every(16, 10, 16), [150, 170]], [150, 420]), 0, 'held');
  assert.ok(run([...every(16, 20, 10), [170, 330], [150, 345], [130, 360], [110, 375], [90, 390], [70, 405]], [60, 412]) < -0.8, 'on its way back');
  assert.ok(Math.abs(run([...every(16, 30, 10), ...Array.from({ length: 12 }, (_, i): [number, number] => [290 + (i % 2), 480 + i * 16])], [290, 680])) < 0.02, 'trembling');
});
