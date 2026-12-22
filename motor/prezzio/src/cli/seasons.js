// prezzio sweep <min> <max> with "seasons" in --config: the best price in each season and for the whole year
const { seasonalSweep } = require('../seasons');
const { fail, money, int } = require('./util');

module.exports = function sweepSeasons(ctx, { minPrice, maxPrice, step, runs }) {
  const { seasons, marketOpts, numAgents, seed, unitCost, fixedCost, marketSize, persona, features, wtpSamples, wtpSmoothing, wtpDistribution, segments, format, csvCell, wtpLabel, hasSwitching, switchingNote, printWtpInfo, machine } = ctx;
  let res;
  try {
    res = seasonalSweep({ ...marketOpts, minPrice, maxPrice, step, runs, numAgents, seed, unitCost, fixedCost, marketSize, persona, featuresOffered: features, wtpSamples, wtpSmoothing, wtpDistribution, segments, seasons });
  } catch (e) {
    fail(e.message);
  }
  const what = res.metric === 'expectedProfit' ? 'profit' : 'revenue';
  const hasSupply = res.seasons.some(s => s.supply !== undefined);
  if (machine) printWtpInfo();
  if (format === 'json') {
    console.log(JSON.stringify(res, null, 2));
    res.notes.forEach(n => console.error(n));
    return;
  }
  if (format === 'csv') {
    console.log(['price'].concat(res.seasons.map(s => `${what}_${s.name}`), ['year', 'best_single_price']).map(csvCell).join(','));
    for (const r of res.table) console.log([r.price].concat(r.values, [r.year, r.price === res.annual.price]).map(csvCell).join(','));
    res.notes.forEach(n => console.error(n));
    return;
  }

  const months = res.seasons.reduce((a, s) => a + s.months, 0);
  console.log(`Seasonal price sweep $${minPrice}–$${maxPrice} · ${res.prices.length} prices · ${runs} runs × ${numAgents} agents · ${wtpLabel()}` +
    (unitCost !== undefined ? ` · cost ${money(unitCost)}` : '') + (features ? ` · features: ${features.join(', ')}` : ''));
  console.log(`${res.seasons.length} seasons · ${months} months` + (marketSize !== undefined ? ` · ${int(marketSize)} potential customers in a month of demand 1` : ''));
  if (hasSwitching) console.log(switchingNote());
  printWtpInfo();
  console.log('');
  const W = Math.max(8, ...res.seasons.map(s => s.name.length));
  const valueHead = marketSize !== undefined ? `${what} / month` : `${what} / cust.`;
  console.log(`  ${'Season'.padEnd(W)} ${'Months'.padStart(6)} ${'Demand'.padStart(7)} ${'Price'.padStart(9)} ${'Buy'.padStart(7)} ${valueHead.padStart(15)}` + (hasSupply ? `  ${'Sold / supply'.padStart(15)}` : ''));
  for (const s of res.seasons) {
    const b = s.best;
    const value = marketSize !== undefined ? b.value : b.perPotentialCustomer;
    const supply = s.supply === undefined ? '' : `  ${`${int(b.sold)} / ${int(s.supply)}`.padStart(15)}${b.supplyBinding ? ' sells out' : ''}`;
    console.log(`  ${s.name.padEnd(W)} ${String(s.months).padStart(6)} ${('x' + s.demand).padStart(7)} ${('$' + b.price).padStart(9)} ${(b.pmfScore.toFixed(1) + '%').padStart(7)} ${money(value).padStart(15)}` + (hasSupply ? supply : ''));
  }
  console.log('');
  const per = marketSize !== undefined ? 'over the year' : 'over the year, per potential customer of a month of demand 1';
  console.log(`Best single price for the whole year: $${res.annual.price}  (${what} ${money(res.annual.value)} ${per})`);
  console.log(`Charging the best price in each season: ${money(res.seasonal.value)} ${per}` +
    (res.seasonalGain !== null ? ` (${res.seasonalGain >= 0 ? '+' : ''}${(res.seasonalGain * 100).toFixed(1)}%)` : ''));
  if (res.fixedCost !== undefined) {
    console.log(`After the yearly fixed cost of ${money(res.fixedCost)}: ${money(res.annual.net)} with one price, ${money(res.seasonal.net)} by season`);
  }
  console.log('  ↳ each season runs the same prices and seeds; months weigh the seasons. It rests on your WTP, demand and supply assumptions.');
  res.notes.forEach(n => console.log(n));
  console.log(`(Base seed ${seed === undefined ? 1 : seed}: the sweep is reproducible)`);
};
