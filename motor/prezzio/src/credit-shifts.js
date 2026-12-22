'use strict';
// Extra stress keys: assumptions a scenario of `stressRates` can shift besides funding, PD, LGD and rho.
// Each key is a shift of YOUR base assumption { add } | { mul } | { set }, clamped to the bounds below. A scenario that does not
// name them leaves them untouched, and they do not appear in its `params`, so a stress without them is identical to before.
//
//   pdSensitivity  relative rise of PD per +10 points of rate (a fraction, 0.15 = +15%)
//   opexPerLoan    cost of one loan granted
//   repeatProb     share of borrowers who finish the term and borrow again (needs repeatCycles > 1)
//   rmax           the range of the highest rate applicants accept: { add } moves both ends by the same points, { mul } scales both
const EXTRA_BOUNDS = { pdSensitivity: [0, 5], opexPerLoan: [0, 1e9], repeatProb: [0, 1] };
const EXTRA_KEYS = [...Object.keys(EXTRA_BOUNDS), 'rmax'];

/** The shifted range of rates applicants accept. `set` is refused: it would say nothing about both ends. */
function shiftRmax(range, spec) {
  const kinds = ['add', 'mul', 'set'].filter(k => spec[k] !== undefined);
  if (kinds.length !== 1 || kinds[0] === 'set' || !Number.isFinite(spec[kinds[0]])) {
    throw new RangeError('invalid shift for rmax: use exactly one of add or mul (a number); to set the range use the rmaxRange option');
  }
  const raw = kinds[0] === 'add' ? range.map(x => x + spec.add) : range.map(x => x * spec.mul);
  const lo = Math.max(0, raw[0]), hi = raw[1];
  if (!(lo < hi)) throw new RangeError(`rmax shift leaves an empty range of accepted rates: [${raw.map(x => Math.round(x * 1e9) / 1e9)}]`);
  return { value: [lo, hi].map(x => Math.round(x * 1e9) / 1e9), clamped: raw[0] < 0 };
}

module.exports = { EXTRA_BOUNDS, EXTRA_KEYS, shiftRmax };
