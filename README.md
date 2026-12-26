# Satellite Risk Model

**Can a business wait for better information and still respond in time?**

A port closure could affect 36% of Vela’s sales and just 10% of Kestrel’s. Yet Vela can wait for confirmation. Kestrel needs to start qualifying another route 11 days before the answer arrives.

This JavaScript model compares exposure and response times from the command line. The visual interface is still a proposal.

## Run the comparison

Run from the repository root with Node.js 24. No packages to install.

```sh
node --test
node examples/compare.mjs
```

The [example](examples/compare.mjs) ranks [five fictional shoe companies](examples/athleticShoes.mjs) by sales exposed to a port closure, a new midsole foam standard and a retailer’s exit from footwear. Each event gets its own table. All figures use planned sales in USD millions for the same 12 months.

## One port, five companies

The port authority expects a decision on day 21 and a possible closure on day 60. Inventory determines each firm’s first shortage. Day 0 is today. Durations use elapsed calendar days.

| Company | Sales tied to port | Share of total company sales | First possible shortage | Latest start | Slack if waiting |
| --- | ---: | ---: | ---: | ---: | ---: |
| Kestrel | $42M | 10.0% | Day 60 | Day 10 | −11 days |
| Rook | $32M | 12.8% | Day 69 | Day 13 | −8 days |
| Arden | $25M | 15.6% | Day 74 | Day 28 | +7 days |
| Vela | $18M | 36.0% | Day 80 | Day 30 | +9 days |
| Solis | $12M | 12.0% | Day 64 | Day 28 | +7 days |

Kestrel and Vela both need 50 days to qualify another route. Starting on day 21 means finishing on day 71. Vela’s stock buys it 20 extra days.

### Try a change in inventory

In this example, each extra day of inventory delays the first shortage by one day. Run this from the repository root to try 11 days of stock at Vela instead of 20.

```sh
node examples/compare.mjs --vela-stock=11
```

The shortage moves to day 71. The response finishes on the same day, so waiting leaves no margin. The share of sales tied to the port stays at 36%.

### What exposure means

The [exposure calculation](src/assessExposure.mjs) divides sales tied to the event by **total company sales**. Of Vela’s $50M in planned sales, 90% comes from athletic shoes and 36% depends on the port.

Exposed sales measure dependence. Rerouting could prevent a loss. **Exposures can overlap.** A single pair of shoes could travel through the port, contain the affected foam and sell through the departing retailer. Adding the three exposures could count that sale three times.

## A business moving through a market

Think of a business as a ship. Even if it holds its course, the waters around it can change.

| Perspective | Question | Evidence to examine |
| --- | --- | --- |
| **Position** · Reputational | Where do we stand today? | Customer trust, renewal rates, market share and commercial results |
| **Visibility** · Strategic | How well do we understand the market, and when will we learn more? | Competing explanations, gaps in evidence and expected decisions |
| **Movement** · Operational | What can we change, how quickly and at what cost? | Available capacity, lead times, dependencies and reversible steps |

Track reputation and results separately. A company can win more business while losing customer trust.

## How the timing works

The [response window](src/responseWindow.mjs) evaluates one proposed action at a time.

- **Latest start day** = first possible direct impact day − remaining days of work
- **Slack if waiting** = latest start day − expected confirmation day

Zero slack means finishing on the impact day with no margin. A negative latest start means even starting today would be too late. The calculation assumes work can start immediately at confirmation and the duration includes every required step. The example assumes a known event start day. Use `null` for an unknown impact day, confirmation day or response time. Results that depend on them stay unknown.

### What could close an 11-day gap?

Six of an HVAC contractor’s next ten installations depend on a distributor that may reserve stock for its own crews. Confirmation is due on day 21. The first affected job is on day 60. Qualifying another supplier takes 50 days.

The contractor could obtain a firm answer by day 10, reduce the work remaining at confirmation to 39 days or secure enough inventory to move the first shortage to day 71. Each option leaves zero margin.

If 12 days of preparation count toward qualification, doing them before confirmation leaves 38 days of work and a day 59 finish. What would that preparation cost if the distributor keeps its current policy? Timing alone cannot establish the likelihood of disruption or whether early action is worth the cost.

## Proposed visual model

The star represents the athletic shoe market. Planet area shows each firm’s shoe sales. Three orbital bands group firms by the share of sales from shoes. Closer planets are more specialized.

Each moon represents one company’s exposure to an event. Its area shows exposed dollars in the market view and the fraction of total company sales in the focused view. In the focused view, distance from the planet shows time to first possible direct impact. Angular motion is decorative.

## What to investigate next

- **Concentration.** Can we identify which sales depend on multiple events and count those sales once?
- **Propagation.** When would a supply delay lead to lost referrals or a cash shortfall?
- **Opportunity.** Could a firm with spare capacity win business during a competitor’s shortage?

The first design test is whether someone can identify the company that needs to act first and explain why. Compare time and accuracy against the table above.

## Author

[Dylan Todd](https://dylantodd.us/) · Business Strategy & Operations
