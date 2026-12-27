# Satellite Risk Model

An interactive market atlas for examining a company's position, its dependencies and events in the surrounding market. The first study covers three footwear businesses, two annual reporting periods and two acquisitions.

**How can a company sell more shoes in dollars while becoming less dependent on footwear?** Select adidas, switch from FY2024 to FY2025, then compare USD and %. Footwear revenue rises from $15.12B to $16.09B in translated dollars. Footwear's share of group sales falls from 59.0% to 57.4%.

## Run locally

Use Node.js 24 from the repository root. No packages or API keys are required.

```sh
node --test
node scripts/serve.mjs
```

Open [the atlas](http://127.0.0.1:4173/). Stop the preview with Ctrl+C. Opening the source HTML directly will not load the local modules in most browsers.

## Explore the atlas

- **Rotate** by dragging or using the arrow keys. Zoom with the wheel, a pinch or the camera controls. Recenter if an object moves out of view. The orbit button pauses decorative motion.
- **Select a company** for a closer view. Select the enlarged company again for its figures, or choose a satellite for a channel breakdown. Escape closes a detail or returns to market view.
- **Switch the fiscal year** to change the reported company snapshot. USD and % switch the labels between annual sales and shares of that company’s total revenue.
- **Play or scrub event history.** The arrows skip between reported or entered milestones. Company accounts stay fixed at the selected year. The replay is retrospective. It does not reconstruct the information available to an executive on a specific date.
- **Open Summary** for the peer comparison, sales bounds and sources. **Events** opens the dated record. **Add event** places an observation or assumption on the timeline for a company or the market. Local entries stay in memory in this tab until removed or reloaded. They have no effect on reported sales.

## Visual conventions

| Mark | Meaning |
| --- | --- |
| Center | The footwear niche |
| Company | In market view, projected area scales with footwear sales in USD. Orbital radius decreases as the share of group sales from footwear increases. |
| Satellite | A company-specific channel dependency. Area scales with the upper bound in dollars across the market and the upper share of group sales inside a company. Click for the full range. |
| Traveling diamond | One dated event. Progress represents the fraction of time elapsed between its two dates. A transaction closing establishes no loss or gain at another business. |
| Purple track | Local observation or assumption, distinguished in its detail card |

The renderer projects three-dimensional coordinates onto a rotating orthographic camera. Equal-size spheres retain equal projected areas at different depths. View angle changes apparent distance to the center. Use the percentage labels for precise comparison. Screen proximity, orbital drift, surface patterns, angular position and path curvature have no predictive meaning. The display is a map, not a gravitational simulation.

## Evidence and units

The [footwear module](markets/footwear.mjs) keeps reported figures in their original units. Both years come from the 2025 disclosures, including their comparative columns. The sample includes casual and athletic footwear. Footwear mix is a company's own revenue concentration, not its market share.

| Company and source | FY2024 footwear | FY2025 footwear | FY2025 group sales |
| --- | ---: | ---: | ---: |
| [adidas](https://www.report.adidas-group.com/2025/en/group-management-report-financial-review/business-performance/income-statement.html) | $15.12B | $16.09B | $28.05B |
| [PUMA](https://annual-report.puma.com/2025/en/consolidated-financial-statements/notes-to-the-consolidated-income-statement/index.html) | $5.12B | $4.65B | $8.25B |
| [Geox](https://www.geox.biz/static/upload/fy2/fy2025-results1.pdf#page=3) | $646.9M | $622.0M | $688.1M |

The [snapshot calculation](src/snapshot.mjs) uses [Federal Reserve annual averages](https://fred.stlouisfed.org/series/AEXUSEU) of USD 1.0820 per EUR in 2024 and 1.1306 in 2025. The browser creates both snapshots at startup. Playback requires no rate lookups. USD trends include currency movement. Ratios use the source figures. Another market with point-in-time balances may require a different conversion policy.

### Sales bounds

The cited tables give sales by product and channel separately. If both measures use the same sales base, the minimum possible overlap is max(0, footwear + channel − group). The maximum is min(footwear, channel). The bounds describe the sales distribution, not supplier dependence, customer-specific exposure or a forecast loss. Do not add the upper limits. Geox direct sales combine retail and web. Its wholesale series includes some franchisees. Unallocated differences remain unassigned.

### Reported events

| Event | Announced | Closed |
| --- | --- | --- |
| 3G Capital acquires Skechers | [May 5, 2025](https://www.sec.gov/Archives/edgar/data/1065837/000119312525112159/d943603dex991.htm) | [September 12, 2025](https://about.skechers.com/press-release/3g-capital-completes-acquisition-of-skechers) |
| DICK’S acquires Foot Locker | [May 15, 2025](https://investors.dicks.com/news/press-releases/news-details/2025/DICKS-Sporting-Goods-to-Acquire-Foot-Locker-to-Create-a-Global-Leader-in-the-Sports-Retail-Industry/default.aspx) | [September 8, 2025](https://investors.dicks.com/news/press-releases/news-details/2025/DICKS-Sporting-Goods-Completes-Acquisition-of-Foot-Locker/) |

The [event records](markets/footwearEvents.mjs) are curated examples. There is no live feed. Dates use whole UTC calendar days. A same-day record is treated as a completed milestone on that date.

## Observation and planning

The atlas and [timeline](src/timeline.mjs) require no mitigation plan. The observation model separates the company's position, its persistent dependencies and the dated event record. An entry can be recorded before anyone knows the probability or financial impact.

The optional planning example has a separate entry point. It uses illustrative response assumptions and the existing [response window](src/responseWindow.mjs). It cannot modify the atlas. The two examples use the same company records.

```sh
node examples/market.mjs --year=2025
node examples/market.mjs --year=2024
node examples/plan.mjs --firm=puma --buffer=5
node examples/plan.mjs --firm=geox --channel=direct --day=21
```

The original five-company [fictional case study](docs/response-window.md) remains reproducible with `node examples/compare.mjs`.

### Extension boundary

An industry module owns its units, definitions, reporting periods, disclosures and dependencies. Shared events should retain one identity and calendar across industries. The renderer currently uses a curated three-company layout. A second industry would need its own validated data and visual mappings. A future response plan should refer to an event and company without changing the original observations.

[Dylan Todd](https://dylantodd.us/) · Business Strategy & Operations
