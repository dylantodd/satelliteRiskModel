import { parseArgs } from 'node:util';
import { assessExposure } from '../src/assessExposure.mjs';
import { events, firms, withPortInventory } from './athleticShoes.mjs';

const { values } = parseArgs({ options: { 'vela-stock': { type: 'string' } } });
const stock = values['vela-stock'];
if (stock !== undefined && !/^\d+$/.test(stock)) {
  throw new RangeError('Use a whole number of days, e.g. --vela-stock=11');
}
const scenario = firms.map(firm => firm.name === 'Vela' && stock !== undefined
  ? withPortInventory(firm, Number(stock)) : firm);
if (stock !== undefined) console.log('Vela inventory cover in days:', stock);

for (const event of events) {
  console.log(event.name, '· illustrative annual sales in USD millions');
  const rows = scenario.map(firm => {
    const result = assessExposure(firm, event);
    return {
      company: firm.name,
      exposed: result.exposedSales,
      share: result.share === null ? null : (100 * result.share).toFixed(1) + '%',
      impactDay: result.impactDay,
      latestStart: result.latestStartDay,
      slackIfWaiting: result.slackDays,
    };
  });
  console.table(rows.sort((a, b) => b.exposed - a.exposed));
}
