import { responseWindow } from './responseWindow.mjs';

// One shared event, one firm's dependence and one possible response.
// Supply all sales in the same currency, unit and period. Use null for unknowns.
export function assessExposure(firm, event, leadOverride) {
  const link = firm.exposure[event.id];
  if (!link) throw new RangeError('No exposure record for this firm and event');

  const { companySales, nicheSales } = firm;
  const { exposedSales, impactDay } = link;
  for (const amount of [companySales, nicheSales, exposedSales]) {
    if (amount !== null && (!Number.isFinite(amount) || amount < 0)) {
      throw new TypeError('Sales must be finite, nonnegative numbers or null');
    }
  }
  const known = [exposedSales, nicheSales, companySales].filter(n => n !== null);
  if (known.some((n, i) => i > 0 && n < known[i - 1])) {
    throw new RangeError('Exposed sales cannot exceed niche sales or total company sales');
  }
  if (!Number.isSafeInteger(event.startDay) || event.startDay < 0) {
    throw new RangeError('Specify a nonnegative whole start day for the event');
  }
  if (impactDay !== null && impactDay < event.startDay) {
    throw new RangeError('Direct impact precedes the event in this scenario');
  }

  const leadDays = leadOverride === undefined ? link.leadDays : leadOverride;
  return {
    exposedSales,
    share: companySales > 0 && exposedSales !== null ? exposedSales / companySales : null,
    impactDay,
    leadDays,
    ...responseWindow({ impactDay, confirmationDay: event.confirmationDay, leadDays }),
  };
}
