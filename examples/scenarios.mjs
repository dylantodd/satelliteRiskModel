import { market } from '../markets/footwear.mjs';
import { reachesMarket } from '../src/scenario.mjs';

// Scenario definitions are independent of any one industry's data format.
// Reach identifies candidates for analysis. It does not prove exposure.
export const catalog = [
  {
    id: 'orders', title: 'Wholesale order pause', mechanism: 'buyer-pause',
    origin: { kind: 'market', id: 'footwear', label: 'Footwear' },
    reach: { markets: ['footwear'] },
    description: 'Footwear buyers pause new wholesale orders.',
  },
  {
    id: 'payments', title: 'Payment network outage', mechanism: 'payment-failure',
    origin: { kind: 'infrastructure', id: 'payments', label: 'Payments' },
    reach: { industries: ['consumer-goods', 'banking'] },
    description: 'A network failure disrupts direct purchases in stores and online.',
  },
];

// Shared defaults for each hypothetical event. Individual companies have
// supplied neither operational timing nor probability estimates.
export const calendar = { confirmationDay: 20, startDay: 50, probability: null };
export const baseline = { bufferDays: 0, leadDays: 35 };

// These transmission assumptions belong to the optional planning example.

const channelByMechanism = new Map([
  ['buyer-pause', 'wholesale'],
  ['payment-failure', 'direct'],
]);

export const events = catalog
  .filter(event => reachesMarket(event, market) && channelByMechanism.has(event.mechanism))
  .map(event => ({
    ...event, kind: 'channel-disruption', channel: channelByMechanism.get(event.mechanism),
  }));
