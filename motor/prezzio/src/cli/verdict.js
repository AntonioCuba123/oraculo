// Terminal-only result boxes (see style.visual). Pure: they take numbers and return lines; nothing is invented here,
// every figure comes from the simulation that was just printed above.
const ascii = require('./ascii');

const row = (label, value, text = '') => `${label.padEnd(9)}${ascii.meter(value / 100)} ${String(Math.round(value)).padStart(3)}%  ${text}`.trimEnd();

// One price, one run: who buys and what it earns per potential customer
function priceBox({ price, columns, buy, maybe, noBuy, total, pmf, profit, revenue, margin, money }) {
  const lines = [
    row('Buy', total ? buy / total * 100 : 0, `${buy} of ${total}`),
    ...(maybe > 0 ? [row('Maybe', maybe / total * 100, `${maybe} of ${total}`)] : []),
    row('No buy', total ? noBuy / total * 100 : 0, `${noBuy} of ${total}`),
    `PMF score ${pmf}%`,
    profit !== undefined ? `Profit per potential customer: ${money(profit)} (unit margin ${money(margin)})` : `Revenue per potential customer: ${money(revenue)}`
  ];
  if (profit !== undefined && margin < 0) lines.push('[!] The price is below the cost: every sale loses money.');
  return ascii.box(`RESULT AT $${price}`, lines, ascii.width(columns));
}

// One sentence a reader can act on, in plain text (the box above only shows in a terminal). Only numbers from the run just printed;
// the assumption is named every time because the result depends mostly on it.
function bottomLine({ price, pmf, profit, revenue, margin, money }) {
  const assumed = " This rests on your WTP assumption; check it with real customers.";
  const pct0 = Math.round(pmf);
  if (profit === undefined) return `Bottom line: at ${money(price)}, about ${pct0}% of the simulated customers buy, worth ${money(revenue)} of revenue per potential customer. Add --cost to see profit.${assumed}`;
  if (margin < 0) return `Bottom line: at ${money(price)} every sale loses ${money(-margin)}. Raise the price or cut the unit cost.${assumed}`;
  if (margin === 0) return `Bottom line: at ${money(price)} the price equals the unit cost, so nothing is earned per sale. Raise the price or cut the unit cost.${assumed}`;
  if (profit > 0) return `Bottom line: at ${money(price)}, about ${pct0}% buy and each potential customer is worth ${money(profit)} of profit on average.${assumed}`;
  return `Bottom line: at ${money(price)} the margin is ${money(margin)} per sale, but only ${pct0}% buy, so there is no profit per potential customer.${assumed}`;
}

// Many runs: the mean PMF score and where profit or revenue falls across the simulated cohorts
function priceRunsBox({ price, columns, runs, agents, pmf, valueLabel, value, low, high, belowCost, money }) {
  const lines = [
    row('PMF', pmf, `mean, ${runs} runs x ${agents}`),
    `${valueLabel} per customer: ${money(value)} mean`,
    `  P10-P90: ${money(low)} to ${money(high)}`
  ];
  if (belowCost) lines.push('[!] The price is below the cost: every sale loses money.');
  return ascii.box(`RESULT AT $${price}`, lines, ascii.width(columns));
}

// prezzio-credit: the rate that earns most and what happens at it
function rateBox({ rate, columns, takeUp, avgPd, profit, total, warnings }) {
  const lines = [
    row('Take-up', takeUp * 100, 'of applicants accept'),
    `Avg PD of booked loans: ${(avgPd * 100).toFixed(1)}%`,
    `Profit per applicant: ${profit.toFixed(2)}` + (total !== undefined ? ` · total ${total.toFixed(0)}` : '')
  ].map(l => l.replace(' · ', ', '));
  for (const w of warnings) lines.push('[!] ' + w);
  return ascii.box(`BEST RATE ${(rate * 100).toFixed(1)}%`, lines, ascii.width(columns));
}

module.exports = { bottomLine, priceBox, priceRunsBox, rateBox };
