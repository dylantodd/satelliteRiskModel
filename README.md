# Satellite Risk Model

A visual framework for exploring business risk through market position, strategic visibility and the ability to act.

**Can a business wait for better information and still respond in time?**

A contractor expects an answer from its supplier in three weeks. A disruption is two months away at the earliest. Is there time to wait? That depends on how long it takes to qualify a replacement supplier.

**Project status** · Concept and worked example. This repository has no runnable application or tagged release yet.

## A business moving through a market

Think of a business as a ship navigating a changing environment. Its position, its knowledge of the waters ahead and its ability to change course all matter. The market can change even when the business takes no action.

| Perspective | Question | What a business could track |
| --- | --- | --- |
| **Position** · Reputational | Where do we stand today? | Customer trust, renewal rate, share of a target market and commercial performance |
| **Visibility** · Strategic | What do we know about the market, where could we be wrong and when will we learn more? | Evidence, competing explanations, unresolved questions and dates when new information may arrive |
| **Movement** · Operational | What can we change, how quickly and under what constraints? | Available capacity, lead times, dependencies, costs and reversible steps |

Position includes both reputation and commercial results. Keep the measures separate. A company can win more business while losing customer trust.

Visibility describes the company's understanding of its environment. A supplier can announce a policy today that changes deliveries next month. The business learns something today and feels the impact later.

Movement describes the actions available to the company. Two firms with the same information may have different options because one already has a second supplier.

## Worked example · Can we wait for confirmation?

A fictional HVAC contractor buys equipment from a distributor that may start reserving stock for its own installation crews. The contractor has promised installation dates to customers.

The decision is whether to begin qualifying a second supplier before the distributor confirms its policy. All figures below are illustrative. Day 0 is today, and durations use elapsed calendar days.

| Perspective | Working assumption |
| --- | --- |
| Position | The contractor has a 95% on-time record. Six of its next ten booked installations depend on this distributor. |
| Visibility | The distributor expects to confirm its policy on day 21. The policy could affect deliveries on day 60. |
| Movement | Qualifying a second supplier takes 50 days from start to finish. |

The contractor can start as late as **day 10** and still finish by day 60, assuming no delays. Waiting for confirmation means finishing on **day 71**, eleven days after the possible disruption.

| Response | Projected finish | Time left before day 60 |
| --- | ---: | ---: |
| Start the full process today | Day 50 | 10 days |
| Wait for confirmation, then start | Day 71 | 11 days late |
| Complete 12 days of preparatory work before confirmation, then finish the remaining 38 days | Day 59 | 1 day |

The third option works only if those 12 days of work can be completed in advance and count toward the 50-day process. The contractor should first identify which steps qualify and what they cost if the policy never changes.

**Waiting becomes feasible at 39 days.** A 39-day qualification process starting on day 21 finishes on day 60, with no allowance for delays.

### What the calculation tells us

- **Latest start day** = earliest plausible impact day − remaining response time
- **Schedule slack if we wait** = latest start day − expected confirmation day

Negative slack means the specified response would finish late if work begins at confirmation. Other responses may still be available. The timing calculation alone cannot establish the likelihood of disruption, the loss at stake or whether early action is worth its cost.

Keep unknown dates visible. When the timing is uncertain, compare a range of dates and identify where the decision changes.

### Three ways to close the same gap

The contractor could obtain a firm answer by day 10, cut the remaining work at confirmation to 39 days, or secure enough inventory to push the first possible shortage to day 71. Each option closes the same 11-day gap on paper.

Which option can the contractor secure at the lowest cost while keeping its promises to customers?

## Proposed visual model

Keep the business at the center of a view of its immediate surroundings. Each satellite represents one potential event. Selecting it would reveal what is at stake, the evidence behind the assessment and the available responses.

| Visual element | Proposed meaning |
| --- | --- |
| Distance from the business | Time until potential impact. Nearer events could affect the business sooner. |
| Satellite size | Potential impact on a stated business measure, using a common scale within the view. |
| Color and text labels | The perspectives relevant to the event. A single event can involve several. |
| Response timeline | When evidence is expected, when each response must start and when it could finish. |

A separate view could trace the business's own movement over time using measures the company selects. For example, a contractor might compare growth in booked work with the share of jobs it can deliver on schedule.

## First proposed test

Give a reader the contractor's case and let them change the qualification time. Can they identify the last day to act, explain when waiting becomes feasible and name the assumption that changes the answer?

Compare the visual with the table above. If readers reach the same answer faster or catch an assumption they missed, the visual has earned its place.

## Further questions

- **Concentration.** Which commitments depend on the same supplier, customer or sales channel? Count each commitment once even when several categories apply.
- **Propagation.** Under what conditions could a supply delay cause cancellations, lost referrals or a cash shortfall? Which action could interrupt that sequence?
- **Opportunity.** If competitors face the same shortage, could a contractor with spare capacity win new work before the market adjusts?

One hypothesis to test across comparable cases is whether earlier confirmation reduces spending on precautions that turn out to be unnecessary. That would require records of actual decisions, costs and outcomes.

## Author

[Dylan Todd](https://dylantodd.us/) · Business Strategy & Operations
