/** What the mold shows of a project: never more than was decided, and full only when the deck is done. */
import assert from 'node:assert/strict';
import { test } from '../../../shared/tests/phone';
import type { Project } from '../api';
import { inFour, pourOf } from '../pour';

const at = (state: Record<string, unknown> | null, more: Record<string, unknown> = {}) => ({ status: 'ready', load: { total: 0 }, state, ...more }) as unknown as Project;

test('each finished temper fills a channel, the one under way as far as it has come', () => {
  assert.deepEqual(pourOf(at({ round: 1, reviewed: 0, total: 907, remaining: 907, complete: false })), [0]);
  assert.deepEqual(pourOf(at({ round: 3, reviewed: 50, total: 200, remaining: 150, complete: false })), [1, 1, 0.25]);
  assert.deepEqual(pourOf(at({ round: 6, reviewed: 30, total: 120, remaining: 90, complete: false })), [1, 1, 1, 0.25], 'later tempers share the innermost');
  assert.deepEqual(pourOf(at({ round: 1, reviewed: 0, total: 0, remaining: 0, complete: false })), [0], 'nothing to divide by');
});

test('the whole mold is full only for a finished deck', () => {
  assert.deepEqual(pourOf(at({ round: 2, reviewed: 100, total: 100, remaining: 0, complete: true })), [1, 1, 1, 1]);
  assert.ok(pourOf(at({ round: 2, reviewed: 99, total: 100, remaining: 1, complete: true })).some((x) => x < 1));
  assert.deepEqual(pourOf(at(null)), []);
});

test('a day of a hundred decisions fills four channels of twenty-five', () => {
  assert.deepEqual(inFour(0), [0, 0, 0, 0]);
  assert.deepEqual(inFour(30).map((x) => +x.toFixed(6)), [1, 0.2, 0, 0]);
  assert.deepEqual(inFour(140), [1, 1, 1, 1]);
  assert.deepEqual(inFour(null), [0, 0, 0, 0]);
});
