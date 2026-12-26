// Fictional firms. All sales figures are planned USD millions for the same 12 months.
// All dates use day 0 as the assessment date. Each event is recorded once.
export const events = [
  { id: 'port', name: 'Port closure', confirmationDay: 21, startDay: 60,
    description: 'A decision is due on day 21. If the port closes on day 60, inventory determines when each firm runs short.',
    response: 'Qualify an alternate route' },
  { id: 'foam', name: 'Foam standard', confirmationDay: 35, startDay: 95,
    description: 'A proposed materials rule could require new midsole certification for affected shoe lines.',
    response: 'Certify a replacement foam' },
  { id: 'retail', name: 'Retail exit', confirmationDay: 14, startDay: 40,
    description: 'A chain may drop its footwear department. Contract end dates vary across brands.',
    response: 'Move sales to other channels' },
];

export const firms = [
  { name: 'Vela', companySales: 50, nicheSales: 45, exposure: {
    port:   { exposedSales: 18, impactDay: 80, leadDays: 50 },
    foam:   { exposedSales:  9, impactDay: 95, leadDays: 70 },
    retail: { exposedSales:  6, impactDay: 41, leadDays: 23 },
  }},
  { name: 'Kestrel', companySales: 420, nicheSales: 180, exposure: {
    port:   { exposedSales: 42, impactDay: 60, leadDays: 50 },
    foam:   { exposedSales: 28, impactDay: 95, leadDays: 55 },
    retail: { exposedSales: 72, impactDay: 56, leadDays: 46 },
  }},
  { name: 'Arden', companySales: 160, nicheSales: 104, exposure: {
    port:   { exposedSales: 25, impactDay: 74, leadDays: 46 },
    foam:   { exposedSales: 52, impactDay: 95, leadDays: 65 },
    retail: { exposedSales: 12, impactDay: 40, leadDays: 20 },
  }},
  { name: 'Solis', companySales: 100, nicheSales: 55, exposure: {
    port:   { exposedSales: 12, impactDay: 64, leadDays: 36 },
    foam:   { exposedSales: 10, impactDay: 95, leadDays: 58 },
    retail: { exposedSales: 28, impactDay: 52, leadDays: 43 },
  }},
  { name: 'Rook', companySales: 250, nicheSales: 85, exposure: {
    port:   { exposedSales: 32, impactDay: 69, leadDays: 56 },
    foam:   { exposedSales: 18, impactDay: 95, leadDays: 42 },
    retail: { exposedSales: 43, impactDay: 48, leadDays: 34 },
  }},
];

// Scenario assumption: one more day of stock delays the first shortage by one day.
// Change only the timing. The same annual sales still depend on the route.
export function withPortInventory(firm, stockDays) {
  if (!Number.isSafeInteger(stockDays) || stockDays < 0) {
    throw new RangeError('Inventory cover must be a nonnegative whole number of days');
  }
  const closure = events.find(event => event.id === 'port');
  const port = { ...firm.exposure.port, impactDay: closure.startDay + stockDays };
  return { ...firm, exposure: { ...firm.exposure, port } };
}
