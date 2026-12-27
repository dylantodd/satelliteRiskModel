// UTC calendar days avoid changes in local offsets and daylight saving time.
const dayMs = 86_400_000;
const minDay = Date.parse('0000-01-01T00:00:00Z') / dayMs;
const maxDay = Date.parse('9999-12-31T00:00:00Z') / dayMs;

export function dayNumber(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    throw new RangeError('Use a calendar date in YYYY-MM-DD format');
  }
  const day = Date.parse(iso + 'T00:00:00Z') / dayMs;
  // Date.parse can roll an invalid day into the next month.
  if (!Number.isInteger(day) || isoDate(day) !== iso) {
    throw new RangeError('Invalid calendar date');
  }
  return day;
}

export function isoDate(day) {
  if (!Number.isInteger(day) || day < minDay || day > maxDay) {
    throw new RangeError('Use a whole UTC day within years 0000 to 9999');
  }
  return new Date(day * dayMs).toISOString().slice(0, 10);
}

function eventSpan(event) {
  const start = dayNumber(event.start);
  const end = dayNumber(event.end);
  if (end < start) throw new RangeError('End date must be on or after start date');
  return { start, end };
}

// Progress is elapsed time only. Scope and evidence do not alter the clock.
export function eventState(event, day) {
  if (!Number.isSafeInteger(day)) throw new RangeError('Use a whole day for the cursor');
  const { start, end } = eventSpan(event);
  if (day < start) return { phase: 'upcoming', progress: 0 };
  if (day >= end) return { phase: 'closed', progress: 1 };
  return { phase: 'active', progress: (day - start) / (end - start) };
}

export function extent(events) {
  if (!events.length) throw new RangeError('A timeline needs at least one event');
  let start = Infinity;
  let end = -Infinity;
  for (const event of events) {
    const range = eventSpan(event);
    start = Math.min(start, range.start);
    end = Math.max(end, range.end);
  }
  return { start: start - 14, end: end + 14 };
}
