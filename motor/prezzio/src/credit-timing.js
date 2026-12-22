'use strict';
// Timing of a loan: discounting its cash flows and early repayment (prepayment). Both are the user's assumptions and both are
// off by default (rate 0): with them off every function here returns the neutral value (a factor of exactly 1, a hazard of 0)
// and the loan economics are identical to what they were without this module.
//
// `discountRate`: annual rate (a fraction, 0.09 = 9%) that the lender uses to bring a cash flow of month t to today.
// `prepayRate`: annual probability (a fraction) that a borrower who has not defaulted repays the whole balance early.

/** Discount factor of each month 0..n: 1 / (1 + monthly rate)^t, with (1 + monthly rate)^12 = 1 + annual rate. All exactly 1 when the rate is 0. */
function discountFactors(annualRate, n) {
  const out = new Array(n + 1).fill(1);
  if (!(annualRate > 0)) return out;
  const monthly = Math.pow(1 + annualRate, 1 / 12);
  for (let t = 1; t <= n; t++) out[t] = Math.pow(monthly, -t);
  return out;
}

/** Discount factor of an arbitrary month `t` (used to bring a repeat loan, which starts at the end of the previous term, to today). */
function discountAt(annualRate, t) {
  return annualRate > 0 ? Math.pow(1 + annualRate, -t / 12) : 1;
}

/** Monthly probability of repaying early that gives `annualProb` over twelve months. 0 when the annual probability is 0. */
function prepayHazard(annualProb) {
  return annualProb > 0 ? 1 - Math.pow(1 - annualProb, 1 / 12) : 0;
}

module.exports = { discountFactors, discountAt, prepayHazard };
