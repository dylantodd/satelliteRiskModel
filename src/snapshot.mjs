import { salesOverlap } from './channelExposure.mjs';

// Compute bounds and shares in source units. Translate each amount once,
// leaving display precision to the caller. No network or clock dependency.
export function usdSnapshot(rows, unit, usdPerCurrency) {
  if (!Number.isSafeInteger(unit) || unit <= 0 || !Number.isFinite(usdPerCurrency) || usdPerCurrency <= 0) {
    throw new RangeError('A positive unit and exchange rate are required');
  }
  // FRED quotes four decimal places. Multiply in ten-thousandths before
  // dividing to keep the source figures and rate exact through translation.
  const rateTicks = usdPerCurrency * 10_000;
  const usd = value => value * unit * rateTicks / 10_000;
  return rows.map(({ id, name, report, note, companySales, nicheSales, dependencies }) => ({
    id, name, report, note,
    companySales: usd(companySales),
    nicheSales: usd(nicheSales),
    share: nicheSales / companySales,
    dependencies: dependencies.map(({ channel, sales }) => {
      const { low, high, lowShare, highShare } = salesOverlap(companySales, nicheSales, sales);
      return { channel, low: usd(low), high: usd(high), lowShare, highShare, sales: usd(sales) };
    }),
  }));
}
