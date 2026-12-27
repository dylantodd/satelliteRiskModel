import { projectResponse, reachesMarket } from '../src/scenario.mjs';
import { baseline, calendar, events } from '../examples/scenarios.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { exposureFor, salesOverlap } from '../src/channelExposure.mjs';
import { firms, market } from '../markets/footwear.mjs';

const [wholesale, direct] = events;
const [adidas] = firms;

test('60% footwear and 70% wholesale imply a 30–60% overlap', () => {
  assert.deepEqual(salesOverlap(100, 60, 70), {
    low: 30, high: 60, lowShare: 0.3, highShare: 0.6,
  });
});

test('the bounds capture exactly the feasible allocations for small sales bases', () => {
  for (let total = 1; total <= 8; total++) {
    for (let product = 0; product <= total; product++) {
      for (let channel = 0; channel <= total; channel++) {
        const { low, high } = salesOverlap(total, product, channel);
        for (let both = 0; both <= total; both++) {
          const productOnly = product - both;
          const channelOnly = channel - both;
          const neither = total - both - productOnly - channelOnly;
          const feasible = [productOnly, channelOnly, neither].every(n => n >= 0);
          assert.equal(both >= low && both <= high, feasible,
            JSON.stringify({ total, product, channel, both }));
        }
      }
    }
  }
});

test('FY2025 bounds use reported channel amounts in EUR thousands', () => {
  const bounds = (firm, event) => {
    const { low, high } = exposureFor(firm, event);
    return [low, high];
  };
  const actual = Object.fromEntries(firms.map(firm => [
    firm.id, [bounds(firm, wholesale), bounds(firm, direct)],
  ]));
  assert.deepEqual(actual, {
    adidas: [[4254000, 14232000], [0, 9931000]],
    puma: [[1752600, 4113800], [0, 2361100]],
    geox: [[135766, 194280], [355859, 414373]],
  });
});

test('the classification matches independently of company and event names', () => {
  const renamed = { ...adidas, id: 'other', name: 'Another firm' };
  const event = { ...wholesale, id: 'new', title: 'Distributor interruption' };
  assert.deepEqual(exposureFor(renamed, event), exposureFor(adidas, wholesale));
  assert.deepEqual(exposureFor(renamed, { ...event, channel: 'direct' }), exposureFor(adidas, direct));
});

test('a missing dependency or amount is unknown, while zero sales give an exact zero', () => {
  const link = adidas.dependencies.find(d => d.channel === 'wholesale');
  const withSales = sales => ({ ...adidas, dependencies: [{ ...link, sales }] });
  assert.equal(exposureFor({ ...adidas, dependencies: [] }, wholesale), null);
  assert.equal(exposureFor(withSales(null), wholesale), null);
  assert.equal(exposureFor({ ...adidas, nicheSales: null }, wholesale), null);
  assert.deepEqual(exposureFor(withSales(0), wholesale), {
    low: 0, high: 0, lowShare: 0, highShare: 0,
  });
});

test('invalid sales bases and ambiguous classifications fail explicitly', () => {
  assert.throws(() => salesOverlap(0, 0, 0), RangeError);
  assert.throws(() => salesOverlap(10, 11, 2), RangeError);
  assert.throws(() => salesOverlap(10, 5, -1), TypeError);
  assert.throws(() => salesOverlap(10, 2.5, 1), TypeError);
  assert.throws(() => exposureFor(adidas, { ...wholesale, kind: 'other' }), RangeError);
  assert.throws(() => exposureFor(adidas, { ...wholesale, channel: '' }), TypeError);
  const repeated = adidas.dependencies.concat(adidas.dependencies);
  assert.throws(() => exposureFor({ ...adidas, dependencies: repeated }, wholesale), RangeError);
});

test('five extra buffer days and five fewer work days close the same gap differently', () => {
  const buffered = projectResponse(calendar, { ...baseline, bufferDays: 5 });
  const faster = projectResponse(calendar, { ...baseline, leadDays: 30 });
  assert.equal(buffered.slackDays, 0);
  assert.equal(faster.slackDays, 0);
  assert.equal(buffered.impactDay, 55);
  assert.equal(faster.impactDay, 50);
  assert.equal(projectResponse(calendar, baseline).slackDays, -5);
  assert.equal(projectResponse({ ...calendar, confirmationDay: 15 }, baseline).slackDays, 0);
});

test('moving the cursor past confirmation delays unstarted work but leaves impact fixed', () => {
  const early = projectResponse(calendar, baseline, 12);
  const late = projectResponse(calendar, baseline, 23);
  assert.equal(early.actionDay, 20);
  assert.equal(late.actionDay, 23);
  assert.equal(late.impactDay, early.impactDay);
  assert.equal(late.slackDays, early.slackDays - 3);
});

test('probability may be unknown or zero, and days must be nonnegative integers', () => {
  assert.equal(projectResponse(calendar, baseline).probability, null);
  assert.equal(projectResponse({ ...calendar, probability: 0 }, baseline).probability, 0);
  for (const probability of [-1, 1.1, NaN]) {
    assert.throws(() => projectResponse({ ...calendar, probability }, baseline), RangeError);
  }
  assert.throws(() => projectResponse(calendar, baseline, -1), RangeError);
  assert.throws(() => projectResponse(calendar, { ...baseline, leadDays: 0.5 }), RangeError);
});

test('a shared origin does not determine the markets an event can reach', () => {
  const bank = { id: 'community-banks', industry: 'banking' };
  assert.equal(reachesMarket(wholesale, market), true);
  assert.equal(reachesMarket(wholesale, bank), false);
  assert.equal(reachesMarket(direct, market), true);
  assert.equal(reachesMarket(direct, bank), true);
  assert.equal(reachesMarket(direct, { id: 'cement', industry: 'materials' }), false);
  assert.equal(reachesMarket({ ...direct, origin: wholesale.origin }, bank), true);
});
