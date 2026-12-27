import test from 'node:test';
import assert from 'node:assert/strict';
import { usdSnapshot } from '../src/snapshot.mjs';
import { firms, market, rates, snapshot } from '../markets/footwear.mjs';

test('each annual snapshot uses its own USD rate and the same footwear share denominator', () => {
  assert.deepEqual(rates, { 2024: 1.0820, 2025: 1.1306 });
  const [before] = snapshot(2024);
  const [after] = snapshot();
  assert.equal(before.nicheSales, 15_123_114_000);
  assert.equal(after.nicheSales, 16_090_699_200);
  assert.equal(before.share, 13977 / 23683);
  assert.equal(after.share, 14232 / 24811);
  assert.equal(after.dependencies[0].low, 4_809_572_400);
  assert.equal(after.dependencies[0].lowShare, 4254 / 24811);
  assert.equal(snapshot()[2].dependencies[1].low, 402_334_185.4);
});

test('FY2024 comparatives include both channels in the original reporting units', () => {
  const data = snapshot(2024).map(f => [
    f.companySales, f.nicheSales, ...f.dependencies.map(d => d.sales),
  ].map(value => Math.round(value / (1000 * 1.0820))));
  assert.deepEqual(data, [
    [23683000, 13977000, 14172000, 9490000],
    [8398000, 4733600, 5972600, 2425400],
    [663761, 597893, 217134, 446627],
  ]);
});

test('exchange rates change monetary units but preserve the bounds as shares', () => {
  const original = usdSnapshot(firms, market.unit, 1);
  const translated = snapshot();
  for (const [i, firm] of translated.entries()) {
    assert.equal(firm.share, original[i].share);
    for (const [j, d] of firm.dependencies.entries()) {
      const local = original[i].dependencies[j];
      assert.equal(d.lowShare, local.lowShare);
      assert.equal(d.highShare, local.highShare);
      for (const key of ['low', 'high', 'sales']) {
        const expected = local[key] * rates[2025];
        assert.ok(Math.abs(d[key] - expected) <= Number.EPSILON * expected);
      }
    }
  }
});

test('unsupported periods and invalid units fail rather than falling back to a current rate', () => {
  assert.throws(() => snapshot(2026), RangeError);
  assert.throws(() => usdSnapshot(firms, 0, 1), RangeError);
  for (const rate of [null, 0, -1, NaN, Infinity]) {
    assert.throws(() => usdSnapshot(firms, market.unit, rate), RangeError);
  }
});
