import { usdSnapshot } from '../src/snapshot.mjs';

export const market = {
  id: 'footwear', industry: 'consumer-goods', periodEnd: '2025-12-31',
  currency: 'EUR', unit: 1000, frequency: 'annual',
};

export const channels = { wholesale: 'Wholesale', direct: 'Direct' };

// Annual mean USD per EUR. Federal Reserve G.5A, https://fred.stlouisfed.org/series/AEXUSEU
export const rates = Object.freeze({ 2024: 1.0820, 2025: 1.1306 });

// Integer EUR thousands. Both columns come from each issuer's FY2025 release,
// including the FY2024 comparatives as presented in that release.
const observations = [
  {
    id: 'adidas', name: 'adidas',
    report: 'https://www.report.adidas-group.com/2025/en/group-management-report-financial-review/business-performance/income-statement.html',
    note: 'Net Sales Development. Amounts outside the reported channels remain unassigned.',
    2024: { group: 23683000, footwear: 13977000, wholesale: 14172000, direct: 9490000 },
    2025: { group: 24811000, footwear: 14232000, wholesale: 14833000, direct: 9931000 },
  },
  {
    id: 'puma', name: 'PUMA',
    report: 'https://annual-report.puma.com/2025/en/consolidated-financial-statements/notes-to-the-consolidated-income-statement/index.html',
    note: 'Sales by distribution channel and product division. Published channel totals may differ slightly from group sales.',
    2024: { group: 8398000, footwear: 4733600, wholesale: 5972600, direct: 2425400 },
    2025: { group: 7296200, footwear: 4113800, wholesale: 4935000, direct: 2361100 },
  },
  {
    id: 'geox', name: 'Geox',
    report: 'https://www.geox.biz/static/upload/fy2/fy2025-results1.pdf#page=3',
    note: 'FY2025 results, pp. 3–5. Direct combines retail and web. Wholesale includes certain franchise stores. Footwear includes casual styles.',
    2024: { group: 663761, footwear: 597893, wholesale: 217134, direct: 261183 + 185444 },
    2025: { group: 608653, footwear: 550139, wholesale: 194280, direct: 249204 + 165169 },
  },
];

function reportedFigures(year) {
  return observations.map(row => {
    const { id, name, report, note } = row;
    const sales = row[year];
    return {
      id, name, report, note, companySales: sales.group, nicheSales: sales.footwear,
      priorNicheSales: row[year - 1]?.footwear ?? null,
      dependencies: Object.keys(channels).map(channel => ({
        kind: 'sales-channel', channel, sales: sales[channel],
      })),
    };
  });
}

// Keep the original reported units for callers working with the raw figures.
export const firms = reportedFigures(2025);

export function snapshot(year = 2025) {
  if (!Object.hasOwn(rates, year)) throw new RangeError('Choose FY2024 or FY2025');
  return usdSnapshot(reportedFigures(year), market.unit, rates[year]);
}
