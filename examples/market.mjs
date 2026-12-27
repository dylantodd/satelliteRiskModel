import { parseArgs } from 'node:util';
import { channels, snapshot } from '../markets/footwear.mjs';

const { values: { year } } = parseArgs({ options: { year: { type: 'string', default: '2025' } } });
const rows = snapshot(year);
const percent = share => (100 * share).toFixed(1) + '%';
const millions = dollars => '$' + (dollars / 1e6).toLocaleString('en-US', { maximumFractionDigits: 2 });

console.log('FY' + year + ' footwear · USD millions at annual average exchange rates');
console.table(rows.map(firm => ({
  company: firm.name, group: millions(firm.companySales), footwear: millions(firm.nicheSales),
  footwearMix: percent(firm.share),
})));
console.log('Footwear sales through each channel · feasible range and share of group sales');
console.table(rows.flatMap(firm => firm.dependencies.map(d => ({
  company: firm.name, channel: channels[d.channel], low: millions(d.low), high: millions(d.high),
  lowShare: percent(d.lowShare), highShare: percent(d.highShare),
}))));
