'use strict';
// Stress by ranges: instead of a few scenarios chosen by hand, draw N combinations of assumptions from RANGES THE USER GIVES
// (uniform, fixed seed) and report, for every rate, how wide its profit per applicant is: P10, median and P90.
// No range has a default: a range is a statement about what you do not know, and only you know that.
const { createRng } = require('./simulation');
const { stressRates } = require('./credit');

// What a range is a range OF. All are absolute values (fractions) except rmaxAdd, which is a shift (a fraction of rate, as in
// rmax=-10 points = -0.10) added to both ends of the range of the highest rate applicants accept.
const RANGE_KEYS = ['fundingCost', 'pdMedian', 'lgd', 'rho', 'pdSensitivity', 'opexPerLoan', 'repeatProb', 'rmaxAdd'];
const MAX_SAMPLES = 500;

/** Linear-interpolated percentile (q in 0..1) of an ascending array. */
function percentile(sorted, q) {
  if (sorted.length === 1) return sorted[0];
  const pos = q * (sorted.length - 1), lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

function checkRanges(ranges) {
  if (!ranges || typeof ranges !== 'object' || !Object.keys(ranges).length) throw new RangeError('give at least one range, e.g. { fundingCost: [0.08, 0.14] }');
  for (const [k, r] of Object.entries(ranges)) {
    if (!RANGE_KEYS.includes(k)) throw new RangeError(`unknown range "${k}". Use: ${RANGE_KEYS.join(', ')}`);
    if (!Array.isArray(r) || r.length !== 2 || !r.every(Number.isFinite) || r[0] > r[1]) throw new RangeError(`invalid range for ${k}: [low, high] with low <= high`);
  }
}

/**
 * `ranges`: { fundingCost: [0.08, 0.14], pdMedian: [0.03, 0.09], rmaxAdd: [-0.10, 0.10], ... }, drawn uniformly.
 * `samples`: how many combinations (1 to 500). `seed`: reproducible draws (the sweeps keep options.seed, so every combination meets the same applicants).
 */
function sampleStress(min, max, options = {}, ranges, { samples, seed } = {}) {
  checkRanges(ranges);
  if (!Number.isInteger(samples) || samples < 1 || samples > MAX_SAMPLES) throw new RangeError(`invalid samples: ${samples}. Must be an integer from 1 to ${MAX_SAMPLES}`);
  const rng = seed !== undefined ? createRng(seed + 0x6D2B79F5) : Math.random;
  const keys = RANGE_KEYS.filter(k => ranges[k]);
  const scenarios = [];
  for (let i = 0; i < samples; i++) {
    const sc = { name: `s${i + 1}` }, drawn = {};
    for (const k of keys) {
      const [lo, hi] = ranges[k];
      const v = Math.round((lo + (hi - lo) * rng()) * 1e9) / 1e9;
      drawn[k] = v;
      if (k === 'rmaxAdd') sc.rmax = { add: v }; else sc[k] = { set: v };
    }
    scenarios.push({ sc, drawn });
  }
  const res = stressRates(min, max, options, scenarios.map(x => x.sc));
  const runs = res.scenarios.slice(1), base = res.scenarios[0];
  const bestPer = runs.map(r => Math.max(...r.sweep.rows.map(x => x.profitPerApplicant)));
  const rows = res.rates.map((rate, j) => {
    const v = runs.map(r => r.sweep.rows[j].profitPerApplicant), sorted = [...v].sort((a, b) => a - b);
    return {
      rate, p10: percentile(sorted, 0.1), median: percentile(sorted, 0.5), p90: percentile(sorted, 0.9),
      lossShare: v.filter(x => x < 0).length / v.length,
      maxRegret: Math.max(...v.map((x, i) => bestPer[i] - x)),
      base: base.sweep.rows[j].profitPerApplicant
    };
  });
  const top = (key, dir = 1) => rows.reduce((b, r) => (dir * r[key] > dir * b[key] ? r : b), rows[0]);
  const pick = r => ({ rate: r.rate, p10: r.p10, median: r.median, p90: r.p90 });
  const byMedian = top('median'), byP10 = top('p10'), minRegret = top('maxRegret', -1);
  const edge = r => r.rate === rows[0].rate || r.rate === rows[rows.length - 1].rate;
  return {
    samples, seed, ranges, rates: res.rates, rows,
    bestByMedian: pick(byMedian), bestByP10: pick(byP10), minRegret: { ...pick(minRegret), maxRegret: minRegret.maxRegret },
    atEdge: [byMedian, byP10, minRegret].some(edge),
    clamped: [...new Set(runs.flatMap(r => r.clamped))]
  };
}

/** Parse "funding=8:14,pd=3:9,rmax_add=-10:10" (percent for funding, pd and rmax_add; plain numbers for the rest). Throws RangeError. */
function parseRanges(text) {
  const KEYS = { funding: ['fundingCost', 100], pd: ['pdMedian', 100], lgd: ['lgd', 1], rho: ['rho', 1], 'pd-sensitivity': ['pdSensitivity', 1], opex: ['opexPerLoan', 1], 'repeat-prob': ['repeatProb', 1], rmax_add: ['rmaxAdd', 100] };
  const out = {};
  for (const part of String(text).split(',').map(x => x.trim()).filter(Boolean)) {
    const eq = part.indexOf('=');
    const k = part.slice(0, eq).trim(), body = part.slice(eq + 1).split(':').map(x => x.trim());
    if (eq < 1 || !KEYS[k]) throw new RangeError(`--range "${part}": use ${Object.keys(KEYS).join('=LOW:HIGH, ')}=LOW:HIGH`);
    const [key, div] = KEYS[k], nums = body.map(Number);
    if (body.length !== 2 || body.some(x => x === '') || !nums.every(Number.isFinite)) throw new RangeError(`--range "${part}": use ${k}=LOW:HIGH with two numbers`);
    if (nums[0] > nums[1]) throw new RangeError(`--range "${part}": LOW is above HIGH`);
    if (out[key]) throw new RangeError(`--range names ${k} twice`);
    out[key] = [nums[0] / div, nums[1] / div];
  }
  if (!Object.keys(out).length) throw new RangeError('--range is empty');
  return out;
}

module.exports = { sampleStress, parseRanges, percentile, RANGE_KEYS, MAX_SAMPLES };
