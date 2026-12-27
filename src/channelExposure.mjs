// Both totals must be subsets of the same sales base. An unknown overlap
// is an interval, even when all three marginal totals are known exactly.
export function salesOverlap(total, product, channel) {
  for (const value of [total, product, channel]) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new TypeError('Supply nonnegative integer amounts in a common unit');
    }
  }
  if (total === 0 || product > total || channel > total) {
    throw new RangeError('Both subtotals must fit within a positive sales base');
  }
  const low = Math.max(0, product - (total - channel));
  const high = Math.min(product, channel);
  return { low, high, lowShare: low / total, highShare: high / total };
}

// A local sales footprint exists even when no disruption is present.
export function dependencyRange(firm, link) {
  if (!link || link.sales === null || firm.nicheSales === null || firm.companySales === null) return null;
  return salesOverlap(firm.companySales, firm.nicheSales, link.sales);
}

// Each rule selects a persistent company dependency by its classification.
// A new title or a new matching channel requires no new event logic.
const rules = new Map([
  ['channel-disruption', {
    dependency: 'sales-channel',
    matches: (event, dependency) => dependency.channel === event.channel,
  }],
]);

export function exposureFor(firm, event) {
  const rule = rules.get(event.kind);
  if (!rule) throw new RangeError('Unsupported event class');
  if (!event.channel) throw new TypeError('Missing channel classification');
  const links = firm.dependencies.filter(d => d.kind === rule.dependency && rule.matches(event, d));
  if (links.length > 1) throw new RangeError('Ambiguous channel total');
  return dependencyRange(firm, links[0]);
}
