'use strict';
// Lifetime value for the MCP tools price_sweep and price_check: the optional inputs, their checks and the shape of the answer.
// Everything here is the user's assumption (churn, horizon, discount, CAC, the slope of churn against price, market size, fixed cost):
// nothing is defaulted except what the CLI already defaults (horizon 12 months, discount 0), and with none of the inputs the answers
// of both tools are exactly what they were.
const r2 = x => (x === undefined || x === null ? x : Math.round(x * 1e2) / 1e2);
const r4 = x => (x === undefined || x === null ? x : Math.round(x * 1e4) / 1e4);

const PROPERTIES = {
  market_size: { type: 'integer', description: 'Size of ONE cohort of potential customers, not a monthly inflow (optional): adds expected buyers and the net profit of that cohort over the horizon. The user\'s assumption' },
  fixed_cost: { type: 'number', description: 'Fixed cost over the period (optional; needs market_size to matter). The user\'s assumption' },
  churn_monthly: { type: 'number', description: 'Share of customers lost each month, 0 to 1 (optional): turns on the lifetime value (LTV, LTV/CAC, payback). The user\'s assumption: ask for it' },
  horizon_months: { type: 'integer', description: 'Months counted for the lifetime value (default 12; needs churn_monthly)' },
  discount_monthly: { type: 'number', description: 'Monthly discount rate for the lifetime value (default 0; needs churn_monthly)' },
  cac_per_buyer: { type: 'number', description: 'Cost to acquire one buyer: adds LTV/CAC and the payback period (needs churn_monthly)' },
  churn_slope: { type: 'number', description: 'Churn depends on the price: monthly churn added per +100% of price over churn_ref_price (0.015 is 1.5 points; needs churn_monthly and churn_ref_price)' },
  churn_ref_price: { type: 'number', description: 'Price at which churn_monthly was observed (goes with churn_slope)' }
};

/** Reads and checks the optional inputs. Returns { opts, on, echo }: `opts` for the engine, `on` if the lifetime model is on, `echo` for the assumptions. */
function parseLifetime(a, num, InputError) {
  const marketSize = num(a, 'market_size', { min: 1, integer: true });
  const fixedCost = num(a, 'fixed_cost', { min: 0 });
  const churn = num(a, 'churn_monthly', { min: 0, max: 1 });
  const horizon = num(a, 'horizon_months', { min: 1, max: 600, integer: true });
  const discount = num(a, 'discount_monthly', { min: 0 });
  const cac = num(a, 'cac_per_buyer', { min: 0 });
  const churnSlope = num(a, 'churn_slope', {});
  const churnRefPrice = num(a, 'churn_ref_price', { min: 0, exclusiveMin: true });
  if (churn === undefined) {
    for (const [v, n] of [[horizon, 'horizon_months'], [discount, 'discount_monthly'], [cac, 'cac_per_buyer'], [churnSlope, 'churn_slope'], [churnRefPrice, 'churn_ref_price']]) {
      if (v !== undefined) throw new InputError(`"${n}" needs "churn_monthly": the lifetime value starts from the monthly churn rate. Ask the user for it`);
    }
  }
  if ((churnSlope === undefined) !== (churnRefPrice === undefined)) throw new InputError('"churn_slope" and "churn_ref_price" go together: the slope is measured from the price at which "churn_monthly" was observed');
  const opts = { marketSize, fixedCost, churn, horizon, discount, cac, churnSlope, churnRefPrice };
  for (const k of Object.keys(opts)) if (opts[k] === undefined) delete opts[k];
  const on = churn !== undefined;
  const echo = {};
  if (marketSize !== undefined) echo.market_size = marketSize;
  if (fixedCost !== undefined) echo.fixed_cost = fixedCost;
  if (on) {
    echo.lifetime = {
      churn_monthly: churn, horizon_months: horizon ?? 12, discount_monthly: discount ?? 0,
      cac_per_buyer: cac ?? 'not given (no LTV/CAC or payback)',
      churn_vs_price: churnSlope === undefined ? 'constant: the same churn at every price' : { churn_slope: churnSlope, churn_ref_price: churnRefPrice }
    };
  }
  return { opts, on, echo };
}

/** One price of a sweep (engine point) as the answer. */
function lifetimeOfPoint(p, churn) {
  const l = p.lifetime;
  return {
    churn_monthly_used: r4(l.churnAtPrice ?? churn),
    expected_months: l.expectedMonths, ltv_per_buyer: r2(l.ltv), ltv_to_cac: l.ltvToCac === undefined ? undefined : r2(l.ltvToCac),
    payback_months: l.paybackMonths, profit_per_buyer: r2(l.profitPerBuyer),
    profit_per_potential_customer_over_horizon: r2(l.profitPerCustomer),
    net_profit_over_horizon: l.netProfit === undefined ? undefined : r2(l.netProfit)
  };
}

/** The lifetime block of a single price (runMonteCarlo), already summarized across runs. */
function lifetimeOfCheck(l, churn) {
  const s = x => x && { mean: r2(x.mean), p10: r2(x.p10), p50: r2(x.p50), p90: r2(x.p90) };
  return {
    churn_monthly_used: r4(l.churnAtPrice ?? churn), expected_months: l.expectedMonths, ltv_per_buyer: r2(l.ltv),
    ltv_to_cac: l.ltvToCac === undefined ? undefined : r2(l.ltvToCac), payback_months: l.paybackMonths,
    profit_per_potential_customer_over_horizon: s(l.profitPerCustomer),
    net_profit_over_horizon: l.netProfit && s(l.netProfit), prob_break_even: l.probBreakEven
  };
}

module.exports = { PROPERTIES, parseLifetime, lifetimeOfPoint, lifetimeOfCheck };
