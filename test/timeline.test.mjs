import test from 'node:test';
import assert from 'node:assert/strict';
import { events } from '../markets/footwearEvents.mjs';
import { dayNumber, isoDate, eventState, extent } from '../src/timeline.mjs';

test('calendar days round-trip across the epoch, leap days and local clock changes', () => {
  assert.equal(dayNumber('1970-01-01'), 0);
  for (const iso of ['1969-12-31', '2024-02-29', '2025-03-09', '2025-11-02']) {
    assert.equal(isoDate(dayNumber(iso)), iso);
  }
  assert.equal(dayNumber('2025-03-10') - dayNumber('2025-03-08'), 2);
});

test('a replay covers both transactions plus fourteen days on each side', () => {
  const { start, end } = extent([...events].reverse());
  assert.equal(isoDate(start), '2025-04-21');
  assert.equal(isoDate(end), '2025-09-26');
  const phases = date => events.map(e => eventState(e, dayNumber(date)).phase);
  assert.deepEqual(phases('2025-05-14'), ['active', 'upcoming']);
  assert.deepEqual(phases('2025-05-15'), ['active', 'active']);
  assert.deepEqual(phases('2025-09-08'), ['active', 'closed']);
  assert.deepEqual(phases('2025-09-12'), ['closed', 'closed']);
});

test('a company assumption progresses by elapsed time without changing the public ledger', () => {
  const local = { kind: 'assumption', scope: 'puma', start: '2025-03-01', end: '2025-03-05' };
  const at = date => eventState(local, dayNumber(date));
  assert.deepEqual(at('2025-02-28'), { phase: 'upcoming', progress: 0 });
  assert.deepEqual(at('2025-03-01'), { phase: 'active', progress: 0 });
  assert.deepEqual(at('2025-03-02'), { phase: 'active', progress: 0.25 });
  assert.deepEqual(at('2025-03-05'), { phase: 'closed', progress: 1 });
  assert.equal(isoDate(extent([...events, local]).start), '2025-02-15');
  assert.equal(isoDate(extent(events).start), '2025-04-21');
});

test('a same-day observation closes immediately on its date', () => {
  const event = { kind: 'observation', scope: 'market', start: '2025-06-01', end: '2025-06-01' };
  const day = dayNumber(event.start);
  assert.deepEqual(eventState(event, day - 1), { phase: 'upcoming', progress: 0 });
  assert.deepEqual(eventState(event, day), { phase: 'closed', progress: 1 });
  assert.deepEqual(extent([event]), { start: day - 14, end: day + 14 });
});

test('invalid dates, reversed windows and noninteger cursors fail explicitly', () => {
  for (const date of [null, '', '2025-2-2', '2025-02-29', '2025-04-31', '2025-13-01', '2025-06-01T00:00Z']) {
    assert.throws(() => dayNumber(date), RangeError);
  }
  assert.throws(() => isoDate(NaN), RangeError);
  assert.throws(() => eventState(events[0], 0.5), RangeError);
  assert.throws(() => extent([{ start: '2025-10-01', end: '2025-09-30' }]), RangeError);
  assert.throws(() => extent([]), RangeError);
});
