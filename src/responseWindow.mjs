/**
 * Evaluate one response for one business. All days are elapsed from day 0.
 * impactDay is the first day this business could be affected. The market
 * event itself can happen earlier. Use null for any unknown input.
 */
export function responseWindow({ impactDay, confirmationDay, leadDays }) {
  for (const [name, value] of Object.entries({ impactDay, confirmationDay, leadDays })) {
    if (value !== null && (!Number.isSafeInteger(value) || value < 0)) {
      throw new TypeError(`${name} must be a nonnegative safe integer or null`);
    }
  }

  const latestStartDay = impactDay === null || leadDays === null
    ? null : impactDay - leadDays;
  const finishIfWaitingDay = confirmationDay === null || leadDays === null
    ? null : confirmationDay + leadDays;
  if (finishIfWaitingDay !== null && !Number.isSafeInteger(finishIfWaitingDay)) {
    throw new RangeError('Finish day exceeds the safe integer range');
  }

  const slackDays = impactDay === null || finishIfWaitingDay === null
    ? null : impactDay - finishIfWaitingDay;

  // Completing on the impact day is feasible, with no allowance for delay.
  const canWait = slackDays === null ? null : slackDays >= 0;
  return { latestStartDay, finishIfWaitingDay, slackDays, canWait };
}
