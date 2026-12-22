'use strict';
// Churn that depends on the price. The lifetime model starts from ONE monthly churn (`churn`), observed at a reference
// price. With `churnSlope` the churn at another price moves in a straight line:
//   churn(price) = churn + churnSlope * (price - churnRefPrice) / churnRefPrice, kept between 0 and 1.
// `churnSlope` is a fraction of monthly churn per +100% of price over the reference (0.015 = 1.5 points). Both numbers are
// the user's assumptions: with no slope the churn is the same at every price and nothing here applies.

/** Churn at `price` for a validated lifetime config (`life.churn`, and optionally `life.churnSlope` + `life.churnRefPrice`). */
function churnAt(life, price) {
  if (life.churnSlope === undefined) return life.churn;
  const c = life.churn + life.churnSlope * (price - life.churnRefPrice) / life.churnRefPrice;
  return Math.min(1, Math.max(0, c));
}

/** Checks `churnSlope` and `churnRefPrice`: both or none, and both need `churn`. Returns the pair to merge, or {}. */
function validateChurnSlope({ churn, churnSlope, churnRefPrice }) {
  if (churnSlope === undefined && churnRefPrice === undefined) return {};
  if (churn === undefined) throw new TypeError('churnSlope and churnRefPrice need churn: the price-dependent churn starts from the monthly churn rate');
  if (churnSlope === undefined) throw new TypeError('churnRefPrice needs churnSlope');
  if (churnRefPrice === undefined) throw new TypeError('churnSlope needs churnRefPrice: the price at which churn is the observed rate');
  if (!Number.isFinite(churnSlope)) throw new RangeError(`invalid churnSlope: ${churnSlope}. Must be a number (monthly churn added per +100% of price)`);
  if (!Number.isFinite(churnRefPrice) || churnRefPrice <= 0) throw new RangeError(`invalid churnRefPrice: ${churnRefPrice}. Must be a number greater than 0`);
  return { churnSlope, churnRefPrice };
}

module.exports = { churnAt, validateChurnSlope };
