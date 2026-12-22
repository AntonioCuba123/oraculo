// Seasons: the same price sweep under each season of the year, weighted by its length, with an optional
// cap on what you can sell in a season (a harvest, rooms, seats). Answers: the best price in each season,
// the best single price for the whole year, and what charging by season adds.
const { sweepPrices, scaleWtpAssumption } = require('./simulation');

const MAX_SEASONS = 12;
const LIFETIME_KEYS = ['churn', 'churnSlope', 'churnRefPrice', 'horizon', 'discount', 'cac'];
const SEASON_KEYS = new Set(['name', 'months', 'demand', 'wtpScale', 'segmentShares', 'cost', 'supply', 'incumbentPrice']);

const sig = x => Number(x.toPrecision(10));
const round2 = x => Math.round(x * 100) / 100;

function positive(v, label, { zero = false } = {}) {
  if (!Number.isFinite(v) || (zero ? v < 0 : v <= 0)) throw new RangeError(`invalid ${label}: ${v}. Must be a number ${zero ? '>= 0' : 'greater than 0'}`);
  return v;
}

/** Checks the seasons and fills in the defaults (demand 1, wtpScale 1, the base cost). */
function validateSeasons(seasons, base) {
  if (!Array.isArray(seasons) || seasons.length === 0) throw new TypeError('seasons must be a non-empty array');
  if (seasons.length > MAX_SEASONS) throw new RangeError(`Too many seasons (${seasons.length}). Maximum ${MAX_SEASONS}`);
  const lifetime = LIFETIME_KEYS.find(k => base[k] !== undefined);
  if (lifetime) throw new RangeError(`seasons cannot be combined with ${lifetime} yet: in a subscription a season changes when customers arrive, not what they pay each month`);
  const segmentNames = base.wtpDistribution === 'segmented' && Array.isArray(base.segments) ? new Set(base.segments.map((g, i) => (g?.name === undefined ? `segment ${i + 1}` : String(g.name)))) : null;
  const out = seasons.map((s, i) => {
    const at = `seasons[${i}]`;
    if (s === null || typeof s !== 'object' || Array.isArray(s)) throw new TypeError(`${at} must be an object`);
    const unknown = Object.keys(s).find(k => !SEASON_KEYS.has(k) && !k.startsWith('_'));
    if (unknown) throw new RangeError(`${at}: unknown key "${unknown}". Allowed: ${[...SEASON_KEYS].join(', ')}`);
    const name = s.name === undefined ? `season ${i + 1}` : String(s.name);
    const season = {
      name,
      months: positive(s.months, `${at}.months`),
      demand: s.demand === undefined ? 1 : positive(s.demand, `${at}.demand`),
      wtpScale: s.wtpScale === undefined ? 1 : positive(s.wtpScale, `${at}.wtpScale`)
    };
    if (s.cost !== undefined) season.cost = positive(s.cost, `${at}.cost`, { zero: true });
    else if (base.unitCost !== undefined) season.cost = base.unitCost;
    if (s.supply !== undefined) {
      if (base.marketSize === undefined) throw new RangeError(`${at}.supply needs marketSize: the cap is compared with the number of buyers`);
      season.supply = positive(s.supply, `${at}.supply`, { zero: true });
    }
    if (s.incumbentPrice !== undefined) season.incumbentPrice = positive(s.incumbentPrice, `${at}.incumbentPrice`, { zero: true });
    if (s.segmentShares !== undefined) {
      if (!segmentNames) throw new RangeError(`${at}.segmentShares needs market segments (wtpDistribution 'segmented')`);
      if (s.segmentShares === null || typeof s.segmentShares !== 'object' || Array.isArray(s.segmentShares)) throw new TypeError(`${at}.segmentShares must be an object { segment name: share }`);
      for (const [n, v] of Object.entries(s.segmentShares)) {
        if (!segmentNames.has(n)) throw new RangeError(`${at}.segmentShares: unknown segment "${n}". Segments: ${[...segmentNames].join(', ')}`);
        positive(v, `${at}.segmentShares.${n}`, { zero: true });
      }
      season.segmentShares = { ...s.segmentShares };
    }
    return season;
  });
  if (new Set(out.map(s => s.name)).size !== out.length) throw new RangeError('season names must be unique');
  const withCost = out.filter(s => s.cost !== undefined).length;
  if (withCost > 0 && withCost < out.length) throw new RangeError('give a cost to every season, or a base cost (unitCost) for the seasons without one');
  return out;
}

/** The sweep options of one season: the base market with that season's WTP, mix, cost and alternative price. */
function seasonConfig(base, season) {
  let c = season.wtpScale === 1 ? { ...base } : scaleWtpAssumption(base, season.wtpScale);
  if (season.segmentShares) c.segments = c.segments.map((g, i) => {
    const name = g?.name === undefined ? `segment ${i + 1}` : String(g.name);
    return name in season.segmentShares ? { ...g, share: season.segmentShares[name] } : g;
  });
  if (season.cost !== undefined) c.unitCost = season.cost;
  if (season.incumbentPrice !== undefined) c.incumbentPrice = season.incumbentPrice;
  return c;
}

/**
 * Price sweep by season. Every season runs the same price grid with the same seeds (common random numbers).
 *
 * The value of a price in a season is, with `marketSize`, the money it earns in one month of that season
 * (margin x units sold, where units sold = min(buyers, supply) and buyers = marketSize x demand x share who buy),
 * and without it, demand x the profit (or revenue) per potential customer. The year weighs each season by its months.
 *
 * @param {object} options - Same as sweepPrices, plus `seasons`: [{ name?, months, demand?, wtpScale?, segmentShares?,
 *   cost?, supply?, incumbentPrice? }] (1 to 12). `fixedCost` is read as a yearly cost.
 * @returns {{metric: string, unit: string, prices: number[], seasons: object[], table: object[], annual: object, seasonal: object, seasonalGain: number|null, notes: string[]}}
 */
function seasonalSweep(options = {}) {
  const { seasons: raw, fixedCost, ...base } = options;
  const seasons = validateSeasons(raw, base);
  if (fixedCost !== undefined && (!Number.isFinite(fixedCost) || fixedCost < 0)) throw new RangeError(`invalid fixedCost: ${fixedCost}. Must be a number >= 0`);
  const hasCost = seasons.some(s => s.cost !== undefined);
  const metric = hasCost ? 'expectedProfit' : 'expectedRevenue';
  const { marketSize } = base;
  const runs = seasons.map(s => ({ s, res: sweepPrices(seasonConfig(base, s)) }));
  const prices = runs[0].res.points.map(p => p.price);

  // value of each price in each season (per month of the season)
  const detail = runs.map(({ s, res }) => res.points.map(p => {
    const row = { price: p.price, pmfScore: p.pmfScore, perPotentialCustomer: p[metric] };
    if (marketSize === undefined) {
      row.value = sig(s.demand * p[metric]);
    } else {
      const buyers = marketSize * s.demand * p.pmfScore / 100;
      const sold = s.supply === undefined ? buyers : Math.min(buyers, s.supply);
      row.buyers = round2(buyers);
      row.sold = round2(sold);
      if (s.supply !== undefined) row.supplyBinding = buyers > s.supply;
      row.value = sig((hasCost ? p.price - s.cost : p.price) * sold);
    }
    return row;
  }));

  const table = prices.map((price, j) => {
    const values = detail.map(d => d[j].value);
    return { price, values, year: sig(seasons.reduce((a, s, i) => a + s.months * values[i], 0)) };
  });
  const annualRow = table.reduce((b, r) => (r.year > b.year ? r : b), table[0]);
  const out = seasons.map((s, i) => {
    const best = detail[i].reduce((b, r) => (r.value > b.value ? r : b), detail[i][0]);
    const atAnnual = detail[i][prices.indexOf(annualRow.price)];
    return { ...s, best, atAnnualPrice: atAnnual };
  });
  const seasonalValue = sig(out.reduce((a, s) => a + s.months * s.best.value, 0));
  const notes = [];
  const priceMovers = seasons.some(s => s.wtpScale !== 1 || s.segmentShares || s.supply !== undefined || s.incumbentPrice !== undefined || (hasCost && s.cost !== seasons[0].cost));
  if (!priceMovers) notes.push('ℹ Your seasons differ only in demand: more or fewer customers do not change the best price unless you cap what you can sell (supply).');
  if (out.some(s => s.best.supplyBinding)) notes.push('ℹ In a season marked "sells out" you sell all your supply: there the price is set by what you have, not by demand.');
  if (out.some(s => s.best.price === prices[0] || s.best.price === prices[prices.length - 1]) || annualRow.price === prices[0] || annualRow.price === prices[prices.length - 1]) {
    notes.push('⚠ An optimum is at an end of the evaluated range: widen it to confirm there is no better price outside.');
  }
  const result = {
    metric,
    unit: marketSize === undefined ? 'per potential customer, weighted by demand' : 'per month of the season',
    prices,
    seasons: out,
    table,
    annual: { price: annualRow.price, value: annualRow.year },
    seasonal: { value: seasonalValue },
    seasonalGain: annualRow.year > 0 ? Math.round((seasonalValue / annualRow.year - 1) * 10000) / 10000 : null,
    notes
  };
  if (fixedCost !== undefined) {
    if (marketSize === undefined) throw new RangeError('fixedCost with seasons needs marketSize: it is a yearly cost compared with yearly earnings');
    result.fixedCost = fixedCost;
    result.annual.net = sig(annualRow.year - fixedCost);
    result.seasonal.net = sig(seasonalValue - fixedCost);
  }
  return result;
}

module.exports = { seasonalSweep, validateSeasons, MAX_SEASONS };
