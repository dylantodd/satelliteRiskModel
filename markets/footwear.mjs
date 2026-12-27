import { catalog } from '../examples/scenarios.mjs';
import { reachesMarket } from '../src/scenario.mjs';

export const market = {
  id: 'footwear', industry: 'consumer-goods', periodEnd: '2025-12-31',
  currency: 'EUR', unit: 1000, frequency: 'annual',
};

// Reported FY2025 figures, normalized to integer EUR thousands. These are
// company totals, not observations of any particular hypothetical disruption.
export const firms = [
  {
    id: 'adidas', name: 'adidas', companySales: 24811000, nicheSales: 14232000, priorNicheSales: 13977000,
    dependencies: [
      { kind: 'sales-channel', channel: 'wholesale', sales: 14833000 },
      { kind: 'sales-channel', channel: 'direct', sales: 9931000 },
    ],
    report: 'https://www.report.adidas-group.com/2025/en/group-management-report-financial-review/business-performance/income-statement.html',
    note: 'Net Sales Development, €m. Channel totals leave €47m unallocated. The report notes items that cannot be attributed directly.',
  },
  {
    id: 'puma', name: 'PUMA', companySales: 7296200, nicheSales: 4113800, priorNicheSales: 4733600,
    dependencies: [
      { kind: 'sales-channel', channel: 'wholesale', sales: 4935000 },
      { kind: 'sales-channel', channel: 'direct', sales: 2361100 },
    ],
    report: 'https://annual-report.puma.com/2025/en/consolidated-financial-statements/notes-to-the-consolidated-income-statement/index.html',
    note: 'Sales by distribution channel and product division, €m. The €0.1m difference between group sales and the channel sum is left unassigned.',
  },
  {
    id: 'geox', name: 'Geox', companySales: 608653, nicheSales: 550139, priorNicheSales: 597893,
    dependencies: [
      { kind: 'sales-channel', channel: 'wholesale', sales: 194280 },
      { kind: 'sales-channel', channel: 'direct', sales: 249204 + 165169 },
    ],
    report: 'https://www.geox.biz/static/upload/fy2/fy2025-results1.pdf#page=3',
    note: 'FY2025 results, pp. 3–5, € thousands. Direct combines retail and web. Wholesale includes certain franchise stores. Footwear includes casual styles.',
  },
];

export const channels = { wholesale: 'Wholesale', direct: 'Direct' };

// Only this market interprets a payment disruption as a direct sales shock.
// A bank could connect the same event ID to a different local dependency.
const channelByMechanism = new Map([
  ['buyer-pause', 'wholesale'],
  ['payment-failure', 'direct'],
]);

export const events = catalog
  .filter(event => reachesMarket(event, market) && channelByMechanism.has(event.mechanism))
  .map(event => ({
    ...event, kind: 'channel-disruption', channel: channelByMechanism.get(event.mechanism),
  }));
