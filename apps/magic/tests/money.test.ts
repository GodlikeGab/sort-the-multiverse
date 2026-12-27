import assert from 'node:assert/strict';
import { test } from '../../../shared/tests/phone';
import { money, rateIn, toCad, toUsd } from '../money';

test('a rate is only taken when it can be one', () => {
  const of = (v: unknown, d = '2026-12-24') => rateIn({ observations: [{ d, FXUSDCAD: { v } }] });
  assert.deepEqual(of('1.4339'), { cad: 1.4339, day: '2026-12-24' });
  for (const bad of ['', 'x', '0', '-1', '143.39', '0.2', undefined]) assert.equal(of(bad), null);
  assert.equal(of('1.4', 'yesterday'), null);
  for (const bad of [null, {}, { observations: [] }, { observations: [{ d: '2026-12-24' }] }]) assert.equal(rateIn(bad), null);
});
test('US prices are shown in Canadian dollars, and a sum typed in goes back to the same', () => {
  assert.equal(money(10), '$14.34');
  assert.equal(money(0), '$0.00');
  assert.equal(money(1000), '$1,434');
  assert.ok(Math.abs(toUsd(toCad(3.1)) - 3.1) < 1e-9);
});
