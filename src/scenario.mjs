import { responseWindow } from './responseWindow.mjs';

// Scope is explicit. Inferring scope from the source would hide spillovers.
export function reachesMarket(event, market) {
  const { markets = [], industries = [] } = event.reach;
  return markets.includes(market.id) || industries.includes(market.industry);
}

// The cursor asks what is still possible if no work has begun. A company
// can act once confirmation arrives, or today if that date has already passed.
export function projectResponse(calendar, response, day = 0) {
  const { confirmationDay, startDay, probability = null } = calendar;
  const { bufferDays, leadDays } = response;
  for (const n of [day, confirmationDay, startDay, bufferDays, leadDays]) {
    if (!Number.isSafeInteger(n) || n < 0) throw new RangeError('Use whole nonnegative days');
  }
  if (probability !== null && (!Number.isFinite(probability) || probability < 0 || probability > 1)) {
    throw new RangeError('Probability must be null or between zero and one');
  }
  const impactDay = startDay + bufferDays;
  const actionDay = Math.max(day, confirmationDay);
  return {
    impactDay, actionDay, probability,
    ...responseWindow({ impactDay, confirmationDay: actionDay, leadDays }),
  };
}
