# Satellite Risk Model

An interactive study of where a business stands in its market, what it depends on and how long it has to respond.

**Which company relies most on wholesale footwear sales?** The FY2025 figures for adidas, PUMA and Geox let us answer that question in euros. A ranking by share of company sales would require more evidence.

## Run locally

Use Node.js 24 from the repository root. No dependencies to install.

```sh
node --test
node scripts/serve.mjs
```

Open [the local diagram](http://127.0.0.1:4173/). Stop the server with Ctrl+C. The diagram imports the same JavaScript modules as the command-line example. Scenario changes stay in memory until reset or reload.

### Try one decision

1. Compare the wholesale ranges in euros, then select **%**. Which rankings are defensible?
2. Select **PUMA** at day 0. Under the illustrative assumptions, confirmation arrives on day 20. Work takes 35 days and impact starts on day 50. Waiting leaves a five-day gap.
3. Raise **Delay to first impact** from 0 to 5 days. Then press **Restore** and reduce **Response duration** from 35 to 30. Both close the gap. Only the first moves the impact date.
4. Drag the timeline past day 20. It assumes work has yet to start. Watch the remaining margin change.
5. Select **Direct** in the diagram. The second scenario comes from an external payment network. Inspect the source tables and calculation under **Show math**.

To reproduce those assumptions in a separate terminal, run these examples. Each invocation starts fresh.

```sh
node examples/market.mjs
node examples/market.mjs --firm=puma --buffer=5
node examples/market.mjs --firm=puma --lead=30 --day=21
node examples/market.mjs --firm=geox --channel=direct
```

## Reading the diagram

| Mark | Meaning |
| --- | --- |
| Center | The footwear market, including casual and sports footwear |
| Company circle | Area scales with annual footwear sales in market view. The rim traces footwear's share of group sales. |
| Orbit | The inner band marks at least 80% of sales from footwear. Specialization is descriptive. |
| Satellite | A specific company's dependence on a distribution channel. The selected channel is amber. |
| Satellite core and outline | Minimum and maximum possible footwear sales through that channel. Areas use euros in the market and shares of total group sales in company view. |
| Diamond | One hypothetical event with a shared clock. Position along the curve denotes elapsed time. |
| Company dial | Days to or since the first assumed local impact |

The market table can compare euros or percentages independently of the map. The nearby placement of a marker, the bearings of companies and the spacing between satellites have no predictive meaning.

## What the numbers support

All three companies report for the year ended December 31, 2025. The table shows EUR millions. The data file stores integer EUR thousands. The prior-year comparatives support nominal year-over-year changes in footwear sales.

| Company and source | Group | Footwear | Wholesale | Direct | FY2024 footwear |
| --- | ---: | ---: | ---: | ---: | ---: |
| [adidas](https://www.report.adidas-group.com/2025/en/group-management-report-financial-review/business-performance/income-statement.html) | 24,811 | 14,232 | 14,833 | 9,931 | 13,977 |
| [PUMA](https://annual-report.puma.com/2025/en/consolidated-financial-statements/notes-to-the-consolidated-income-statement/index.html) | 7,296.2 | 4,113.8 | 4,935.0 | 2,361.1 | 4,733.6 |
| [Geox](https://www.geox.biz/static/upload/fy2/fy2025-results1.pdf#page=3) | 608.653 | 550.139 | 194.280 | 414.373 | 597.893 |

Channel definitions vary. Geox includes some franchised stores in wholesale. Its direct total combines retail and web. The small differences between group and channel totals at adidas and PUMA remain unallocated. The sample does not measure market share.

### Bounding the intersection

A company can report footwear sales and wholesale sales without publishing wholesale footwear sales in the same table. For two subsets of the same sales base, the [calculation](src/channelExposure.mjs) uses the following limits.

- Minimum = max(0, footwear + channel − group)
- Maximum = min(footwear, channel)

For adidas, the wholesale footwear range is €4,254m to €14,232m. Even the lower limit exceeds PUMA's €4,113.8m ceiling. Their ranges overlap when expressed as shares of group sales. A client could resolve its own uncertainty with sales by product and channel.

These limits describe historical sales consistent with the reported totals. They are neither confidence intervals nor losses. The lower limit on actual loss can be zero even when the lower limit on sales is positive. The channel totals do not establish which customers or transactions use a particular network. Treat the two scenarios separately and avoid adding overlapping exposures.

## One event, several local consequences

The [scenario catalog](examples/scenarios.mjs) separates the origin of a disturbance from its reach. The order pause starts in footwear. A payment outage could reach several industries. Both are hypothetical. The [footwear module](markets/footwear.mjs) maps the transmission mechanism to a local sales channel. Changing a title does not change the rule.

| Layer | Responsibility |
| --- | --- |
| Market data | Define the market, reporting date, unit, sources, company measures and local dependencies. |
| Shared event | Record a stable identity, origin, candidate markets or industries, mechanism and common timing assumptions. |
| Local response | Match a dependency, then apply the firm's assumed delay to first impact and response duration. |
| Display | Render the resulting evidence, bounds and deadlines. |

[Scenario timing](src/scenario.mjs) reuses the [original response window](src/responseWindow.mjs). First impact is onset plus local delay. Under a wait-for-confirmation policy, unstarted work begins on the later of the cursor day or confirmation. Margin is first impact minus that start and the remaining work. Zero leaves no allowance for slippage. Probability starts unknown. An optional input records a subjective chance by day 90. Timing remains conditional on occurrence.

For another industry, begin with its reporting basis. A future banking module could use [quarterly Call Report data](https://cdr.ffiec.gov/public/pws/downloadbulkdata.aspx) and balance-sheet measures. It would need its own definitions for relevant exposures. The shared event clock can be reused. This version implements only the footwear study.

## Original worked example

The [fictional athletic-shoe example](examples/athleticShoes.mjs) remains available for exact, known exposures. It uses illustrative USD millions and a separate scenario calendar.

```sh
node examples/compare.mjs
node examples/compare.mjs --vela-stock=11
```

The original case and decision framework are preserved in [the response window notes](docs/response-window.md).

[Dylan Todd](https://dylantodd.us/) · Business Strategy & Operations
