import test from 'node:test';
import assert from 'node:assert/strict';
import { assessExposure } from '../src/assessExposure.mjs';
import { events, firms, withPortInventory } from '../examples/athleticShoes.mjs';

const [port] = events;
const [vela, kestrel] = firms;

test('one port closure reverses the ranking by dollars and company share', () => {
  const a = assessExposure(vela, port);
  const b = assessExposure(kestrel, port);
  assert.equal(a.exposedSales, 18);
  assert.equal(b.exposedSales, 42);
  assert.equal(a.share, 0.36);
  assert.equal(b.share, 0.1);
  assert.equal(a.slackDays, 9);
  assert.equal(b.slackDays, -11);
});

test('a change to the response changes timing, leaving the exposure and the baseline intact', () => {
  const base = assessExposure(kestrel, port);
  const faster = assessExposure(kestrel, port, 39);
  assert.equal(faster.slackDays, 0);
  assert.equal(faster.canWait, true);
  assert.equal(faster.exposedSales, base.exposedSales);
  assert.equal(faster.share, base.share);
  assert.deepEqual(assessExposure(kestrel, port), base);
});

test('the same unit conversion preserves the share', () => {
  const converted = { ...vela, companySales: 50000, nicheSales: 45000,
    exposure: { port: { ...vela.exposure.port, exposedSales: 18000 } } };
  assert.equal(assessExposure(converted, port).share, assessExposure(vela, port).share);
});

test('unknown totals keep dollars visible. Zero sales have no defined share', () => {
  const partial = assessExposure({ ...vela, companySales: null }, port);
  assert.equal(partial.share, null);
  assert.equal(partial.exposedSales, 18);
  const empty = { companySales: 0, nicheSales: 0,
    exposure: { port: { exposedSales: 0, impactDay: null, leadDays: null } } };
  assert.equal(assessExposure(empty, port).share, null);
  assert.equal(assessExposure({ ...empty, companySales: 50 }, port).share, 0);
});

test('incomplete or impossible records cannot masquerade as zero exposure', () => {
  assert.throws(() => assessExposure(vela, { ...port, id: 'missing' }), RangeError);
  assert.throws(() => assessExposure({ ...vela, nicheSales: 12 }, port), RangeError);
  assert.throws(() => assessExposure({ ...vela, companySales: 40 }, port), RangeError);
  assert.throws(() => assessExposure({ ...vela, companySales: NaN }, port), TypeError);
  assert.throws(() => assessExposure(vela, { ...port, startDay: 81 }), RangeError);
});

test('all 15 example assessments agree with the shared calendar', () => {
  for (const event of events) {
    for (const firm of firms) {
      const result = assessExposure(firm, event);
      assert.ok(result.share > 0 && result.share <= 1);
      assert.equal(result.slackDays, result.impactDay - event.confirmationDay - result.leadDays);
    }
  }
});

test('inventory changes the shortage date independently of response time and sales', () => {
  const baseline = assessExposure(vela, port);
  const reduced = withPortInventory(vela, 11);
  const result = assessExposure(reduced, port);
  assert.equal(result.impactDay, 71);
  assert.equal(result.slackDays, 0);
  assert.equal(result.share, baseline.share);
  assert.equal(result.leadDays, baseline.leadDays);
  assert.equal(assessExposure(withPortInventory(vela, 10), port).slackDays, -1);
  assert.deepEqual(assessExposure(vela, port), baseline);
  assert.deepEqual(assessExposure(reduced, events[1]), assessExposure(vela, events[1]));
  assert.throws(() => withPortInventory(vela, -1), RangeError);
});
