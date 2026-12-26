import assert from 'node:assert/strict';
import test from 'node:test';
import { responseWindow } from '../src/responseWindow.mjs';

const base = { impactDay: 60, confirmationDay: 21, leadDays: 50 };

test('the same policy leaves two contractors with different options', () => {
  const policy = { effectiveDay: 60, confirmationDay: 21 };
  // In this example only, stocked parts cover a known number of days of demand.
  const assess = coverDays => responseWindow({
    impactDay: policy.effectiveDay + coverDays,
    confirmationDay: policy.confirmationDay,
    leadDays: 50,
  });
  assert.deepEqual(assess(0), {
    latestStartDay: 10, finishIfWaitingDay: 71, slackDays: -11, canWait: false,
  });
  assert.deepEqual(assess(20), {
    latestStartDay: 30, finishIfWaitingDay: 71, slackDays: 9, canWait: true,
  });
});

test('39 days fits exactly, 40 days misses the deadline', () => {
  const exact = responseWindow({ ...base, leadDays: 39 });
  assert.equal(exact.slackDays, 0);
  assert.equal(exact.canWait, true);
  assert.equal(responseWindow({ ...base, leadDays: 40 }).canWait, false);
});

test('12 days of transferable preparation leave one day to spare', () => {
  assert.equal(responseWindow({ ...base, leadDays: 50 - 12 }).slackDays, 1);
});

test('each of the three adjustments in the README closes the same gap', () => {
  for (const change of [{ confirmationDay: 10 }, { leadDays: 39 }, { impactDay: 71 }]) {
    assert.equal(responseWindow({ ...base, ...change }).slackDays, 0);
  }
});

test('a start date before today stays negative', () => {
  assert.equal(responseWindow({ ...base, leadDays: 65 }).latestStartDay, -5);
});

test('unknown dates leave independent results intact', () => {
  assert.deepEqual(responseWindow({ ...base, impactDay: null }), {
    latestStartDay: null, finishIfWaitingDay: 71, slackDays: null, canWait: null,
  });
  assert.deepEqual(responseWindow({ ...base, confirmationDay: null }), {
    latestStartDay: 10, finishIfWaitingDay: null, slackDays: null, canWait: null,
  });
  assert.equal(responseWindow({ ...base, leadDays: null }).canWait, null);
});

test('zero is known, including confirmation today', () => {
  assert.equal(responseWindow({ ...base, confirmationDay: 0 }).slackDays, 10);
  assert.equal(responseWindow({ impactDay: 0, confirmationDay: 0, leadDays: 0 }).canWait, true);
});

test('invalid or missing inputs cannot silently become days', () => {
  for (const leadDays of [-1, 0.5, '50', NaN, undefined, Infinity]) {
    assert.throws(() => responseWindow({ ...base, leadDays }), TypeError);
  }
  assert.throws(() => responseWindow({ ...base, leadDays: Number.MAX_SAFE_INTEGER }), RangeError);
});
