import { projectResponse } from '../src/scenario.mjs';
import { baseline, calendar, events } from '../examples/scenarios.mjs';
import { parseArgs } from 'node:util';
import { firms, rates } from '../markets/footwear.mjs';
import { exposureFor } from '../src/channelExposure.mjs';

const { values } = parseArgs({ options: {
  channel: { type: 'string', default: 'wholesale' },
  firm: { type: 'string', default: 'puma' },
  day: { type: 'string', default: '0' },
  buffer: { type: 'string', default: String(baseline.bufferDays) },
  lead: { type: 'string', default: String(baseline.leadDays) },
} });
const event = events.find(e => e.channel === values.channel);
const firm = firms.find(f => f.id === values.firm);
if (!firm || !event) throw new RangeError('Use adidas, puma or geox and wholesale or direct');
function days(key) {
  if (!/^\d+$/.test(values[key])) throw new RangeError('Use whole nonnegative days');
  return Number(values[key]);
}

console.log('FY2025 footwear · USD millions · conditional sales scope, not predicted loss');
console.log('Hypothetical event:', event.title);
console.table(firms.map(company => {
  const x = exposureFor(company, event);
  return x ? {
    name: company.name, low: Number((x.low * rates[2025] / 1000).toFixed(2)), high: Number((x.high * rates[2025] / 1000).toFixed(2)),
    lowShare: (100 * x.lowShare).toFixed(1) + '%', highShare: (100 * x.highShare).toFixed(1) + '%',
  } : { name: company.name, scope: 'Unknown' };
}));
const response = { bufferDays: days('buffer'), leadDays: days('lead') };
const timing = projectResponse(calendar, response, days('day'));
console.log(firm.name, '· assumed response if work has not begun · day', days('day'));
console.log({ ...calendar, ...response, ...timing });
