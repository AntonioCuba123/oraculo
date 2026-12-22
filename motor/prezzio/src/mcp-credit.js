'use strict';
// Timing, repeat business, extra stress keys and ranges for the MCP tools rate_sweep and rate_stress: the optional inputs, their checks
// and the shape of the answer. Everything here is the user's assumption (discount rate, early repayment, repeat business, the ranges
// of what is not known): none has a default, and with none of the inputs the answers of both tools are exactly what they were.
// rate_losses and rate_calibrate refuse the timing and repeat inputs, as the CLI does: their simulated defaults use the schedule to maturity.
const { sampleStress, MAX_SAMPLES } = require('./credit-ranges');
const r2 = x => (x === undefined || x === null ? x : Math.round(x * 1e2) / 1e2);

const PROPERTIES = {
  discount_pct: { type: 'number', description: 'Annual rate, %, that brings each month\'s interest, funding and loss to today (optional, default 0 = undiscounted). The user\'s assumption: the return asked of capital, not the cost of funds. The cost per loan is paid today and is not discounted' },
  prepay_pct: { type: 'number', description: 'Annual probability, %, that a borrower who has not defaulted repays the whole balance early (optional, default 0 = never). The user\'s assumption: look at the last cohorts' },
  repeat_prob: { type: 'number', description: 'Share of borrowers who finish the term without default and borrow again, 0 to 1 (optional, default 0 = off). The user\'s assumption: one number, it does not depend on the rate' },
  cycles: { type: 'integer', description: 'Loans counted per borrower, the first included (default 1; needs repeat_prob above 0)' },
  opex_repeat: { type: 'number', description: 'Cost of a repeat loan (default: opex_per_loan; needs repeat_prob above 0)' },
  repeat_discount_pct: { type: 'number', description: 'Points of annual rate taken off a repeat loan, % (default 0; needs repeat_prob above 0)' }
};
const KEYS = Object.keys(PROPERTIES);

/** For rate_losses and rate_calibrate: refuse what they cannot honour. */
function rejectTiming(a, InputError, tool) {
  const given = KEYS.filter(k => a[k] !== undefined);
  if (given.length) throw new InputError(`${given.map(k => `"${k}"`).join(', ')} apply to rate_sweep and rate_stress, not to ${tool}: ${tool === 'rate_losses' ? 'its simulated defaults use the schedule to maturity, without discounting, early repayment or repeat business' : 'the calibration does not use them'}.`);
}

/** Reads and checks the optional inputs. Returns { opts, on, echo }: `opts` for the engine, `on` if any is active, `echo` for the assumptions. */
function parseTiming(a, num, InputError) {
  const discount = num(a, 'discount_pct', { min: 0, max: 500 });
  const prepay = num(a, 'prepay_pct', { min: 0, max: 100 });
  const repeatProb = num(a, 'repeat_prob', { min: 0, max: 1 });
  const cycles = num(a, 'cycles', { min: 1, max: 50, integer: true });
  const opexRepeat = num(a, 'opex_repeat', { min: 0 });
  const repeatDiscount = num(a, 'repeat_discount_pct', { min: 0, max: 500 });
  if ((cycles !== undefined || opexRepeat !== undefined || repeatDiscount !== undefined) && !(repeatProb > 0)) {
    throw new InputError('"cycles", "opex_repeat" and "repeat_discount_pct" need "repeat_prob" above 0: repeat business starts from the share of borrowers who come back. Ask the user for it');
  }
  const opts = {
    discountRate: discount === undefined ? undefined : discount / 100, prepayRate: prepay === undefined ? undefined : prepay / 100,
    repeatProb, repeatCycles: cycles, repeatOpex: opexRepeat, repeatDiscount: repeatDiscount === undefined ? undefined : repeatDiscount / 100
  };
  for (const k of Object.keys(opts)) if (opts[k] === undefined) delete opts[k];
  const timingOn = discount > 0 || prepay > 0, repeatOn = repeatProb > 0 && cycles > 1;
  const echo = {};
  if (timingOn) echo.timing = { discount_pct: discount ?? 0, prepay_pct: prepay ?? 0, note: 'Profit is the sum of the discounted flows; the cost per loan is paid today. A repeat loan starts at the end of the previous term.' };
  if (repeatOn) echo.repeat_business = { repeat_prob: repeatProb, cycles, opex_repeat: opexRepeat ?? 'same as opex_per_loan', repeat_discount_pct: repeatDiscount ?? 0 };
  return { opts, on: timingOn || repeatOn, repeatOn, echo };
}

// ---- rate_stress: more keys in a scenario (src/credit-shifts.js) ----
const SCENARIO_KEYS = [['rmax', 'rmax', 100], ['pd_sensitivity', 'pdSensitivity', 1], ['opex', 'opexPerLoan', 1], ['repeat_prob', 'repeatProb', 1]];
const shiftSchema = (description, props) => ({ type: 'object', description, properties: props });
const num2 = { type: 'number' };
const SCENARIO_PROPERTIES = {
  rmax: shiftSchema('Moves or scales BOTH ends of the range of the highest rate applicants accept: add in percentage points (-10 = 10 points lower) or mul. No set: use the rmax_* inputs for another range', { add: num2, mul: num2 }),
  pd_sensitivity: shiftSchema('Shift of the rise of default probability per +10 points of rate (a fraction): add, mul or set', { add: num2, mul: num2, set: num2 }),
  opex: shiftSchema('Shift of the cost per loan: add, mul or set', { add: num2, mul: num2, set: num2 }),
  repeat_prob: shiftSchema('Shift of the share of borrowers who come back (a fraction; needs repeat_prob and cycles above 1 in the base)', { add: num2, mul: num2, set: num2 })
};

/** What a scenario changed beyond funding, PD, LGD and rho: only the keys it named, so a scenario without them answers as before. */
function appliedExtra(p) {
  const out = {};
  if (p.rmaxRange) out.rmax_range_pct = p.rmaxRange.map(x => r2(x * 100));
  if (p.pdSensitivity !== undefined) out.pd_sensitivity = r2(p.pdSensitivity);
  if (p.opexPerLoan !== undefined) out.opex_per_loan = r2(p.opexPerLoan);
  if (p.repeatProb !== undefined) out.repeat_prob = r2(p.repeatProb);
  return out;
}

// ---- rate_stress: ranges instead of scenarios ----
const RANGE_MAP = {
  funding_cost_pct: ['fundingCost', 100], pd_median_pct: ['pdMedian', 100], lgd_pct: ['lgd', 100], rho: ['rho', 1],
  pd_sensitivity: ['pdSensitivity', 1], opex: ['opexPerLoan', 1], repeat_prob: ['repeatProb', 1], rmax_add_pct: ['rmaxAdd', 100]
};
const SAMPLE_PROPERTIES = {
  sample: { type: 'integer', description: `Instead of scenarios: draw this many combinations (1 to ${MAX_SAMPLES}) uniformly from "ranges", all on the same applicants, and report P10, median and P90 of each rate's profit. Goes with "ranges" and replaces "presets" and "scenarios"` },
  ranges: {
    type: 'object',
    description: 'The user\'s ranges of what is not known, each [low, high]: no range has a default, ask for them. Percent for the *_pct keys, plain numbers for the rest; rmax_add_pct is added to both ends of the accepted-rate range',
    properties: Object.fromEntries(Object.keys(RANGE_MAP).map(k => [k, { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 }]))
  }
};

function parseRanges(a, InputError) {
  const r = a.ranges;
  if (r === null || typeof r !== 'object' || Array.isArray(r) || !Object.keys(r).length) throw new InputError('"ranges" must be an object with at least one range, e.g. {"funding_cost_pct": [8, 14]}. They are the user\'s: ask for them instead of guessing.');
  const out = {}, echo = {};
  for (const [k, v] of Object.entries(r)) {
    if (!RANGE_MAP[k]) throw new InputError(`unknown range "${k}". Use: ${Object.keys(RANGE_MAP).join(', ')}`);
    if (!Array.isArray(v) || v.length !== 2 || !v.every(x => typeof x === 'number' && Number.isFinite(x))) throw new InputError(`"ranges.${k}" must be [low, high], two numbers`);
    if (v[0] > v[1]) throw new InputError(`"ranges.${k}": low is above high`);
    out[RANGE_MAP[k][0]] = [v[0] / RANGE_MAP[k][1], v[1] / RANGE_MAP[k][1]];
    echo[k] = v;
  }
  return { ranges: out, echo };
}

/** The answer of rate_stress in sample mode. `o` are the engine options already read by the tool. */
function stressBySample(a, num, InputError, ctx) {
  const { minR, maxR, o, assumptions, caveat } = ctx;
  if (a.presets !== undefined || a.scenarios !== undefined) throw new InputError('"sample" and "ranges" replace "presets" and "scenarios": use one or the other');
  const samples = num(a, 'sample', { required: true, min: 1, max: MAX_SAMPLES, integer: true });
  const { ranges, echo } = parseRanges(a, InputError);
  const nRates = Math.floor((maxR - minR) / (o.step * 100) + 1e-9) + 1;
  if (nRates * samples * o.numAgents * o.runs > 4e8) throw new InputError(`Too heavy: ${nRates} rates x ${samples} combinations x ${o.numAgents} applicants x ${o.runs} runs. Use a larger step_pct, fewer combinations, agents or runs.`);
  let r;
  try { r = sampleStress(minR / 100, maxR / 100, o, ranges, { samples, seed: o.seed }); } catch (e) { throw new InputError(e.message); }
  const pick = x => ({ rate_pct: r2(x.rate * 100), p10_profit_per_applicant: r2(x.p10), median_profit_per_applicant: r2(x.median), p90_profit_per_applicant: r2(x.p90) });
  const warnings = [];
  if (r.atEdge) warnings.push('One of the best rates sits at the edge of the range tested: widen min_rate_pct/max_rate_pct.');
  if (r.clamped.length) warnings.push(`Some combinations hit the allowed limit of ${r.clamped.join(', ')} and were capped.`);
  warnings.push('The ranges are the user\'s: P10 and P90 are percentiles of the combinations drawn, not of real outcomes. If the user gave no ranges of their own, do not invent them.');
  return {
    assumptions: { ...assumptions, ranges_given_by_user: echo, combinations: samples },
    best_for_median: pick(r.bestByMedian),
    best_for_p10: pick(r.bestByP10),
    least_regret: { ...pick(r.minRegret), max_regret_per_applicant: r2(r.minRegret.maxRegret) },
    warnings,
    by_rate: r.rows.map(x => ({
      rate_pct: r2(x.rate * 100), p10_profit_per_applicant: r2(x.p10), median_profit_per_applicant: r2(x.median), p90_profit_per_applicant: r2(x.p90),
      share_of_combinations_losing_money_pct: r2(x.lossShare * 100), base_profit_per_applicant: r2(x.base), max_regret_per_applicant: r2(x.maxRegret)
    })),
    caveat: caveat + ' A range shows how much the answer moves inside the ranges given, not what will happen. The ranges are drawn independently: assumptions that move together (funding and risk) are not modelled.'
  };
}

module.exports = { PROPERTIES, KEYS, rejectTiming, parseTiming, SCENARIO_KEYS, SCENARIO_PROPERTIES, appliedExtra, SAMPLE_PROPERTIES, stressBySample };
