'use strict';
// Human output of `prezzio-credit stress --sample N --range ...` (see src/credit-ranges.js).
const money = x => (x < 0 ? '-' : '') + Math.abs(Math.round(x)).toLocaleString('en-US');
const pc = x => (x * 100).toFixed(1) + '%';

const LABELS = { fundingCost: 'funding', pdMedian: 'median PD', lgd: 'LGD', rho: 'rho', pdSensitivity: 'PD sensitivity', opexPerLoan: 'cost per loan', repeatProb: 'repeat probability', rmaxAdd: 'shift of --rmax (points)' };
const showRange = (k, [lo, hi]) => (['fundingCost', 'pdMedian'].includes(k) ? `${pc(lo)} to ${pc(hi)}` : k === 'rmaxAdd' ? `${+(lo * 100).toFixed(2)} to ${+(hi * 100).toFixed(2)}` : `${lo} to ${hi}`);

function printSample(res, runs) {
  console.log(`Stress by ranges: rates ${pc(res.rates[0])}-${pc(res.rates[res.rates.length - 1])} · ${res.samples} combinations drawn uniformly from your ranges · ${runs} runs each${res.seed !== undefined ? ` · seed ${res.seed}` : ''}\n`);
  console.log('Your ranges (no defaults: they are what you do not know):');
  for (const [k, r] of Object.entries(res.ranges)) console.log(`  ${LABELS[k]}: ${showRange(k, r)}`);
  console.log(`\nProfit per applicant across the ${res.samples} combinations:`);
  console.log('  rate       P10    median       P90  loses money     base  max regret');
  const mark = r => [r === res.bestByMedian.rate && 'best median', r === res.bestByP10.rate && 'best P10', r === res.minRegret.rate && 'least regret'].filter(Boolean).join(', ');
  for (const r of res.rows) {
    const m = mark(r.rate);
    console.log(`${pc(r.rate).padStart(6)}  ${money(r.p10).padStart(8)} ${money(r.median).padStart(9)} ${money(r.p90).padStart(9)}  ${pc(r.lossShare).padStart(10)}  ${money(r.base).padStart(7)}  ${money(r.maxRegret).padStart(10)}${m ? '  <- ' + m : ''}`);
  }
  const b = res.bestByMedian, c = res.bestByP10, g = res.minRegret;
  console.log(`\nBest median:  ${pc(b.rate)} (median ${money(b.median)}, from ${money(b.p10)} at P10 to ${money(b.p90)} at P90)`);
  console.log(`Best P10:     ${pc(c.rate)} (in 9 of 10 combinations it earns at least ${money(c.p10)}; median ${money(c.median)})`);
  console.log(`Least regret: ${pc(g.rate)} (never more than ${money(g.maxRegret)} below the best rate of any combination)`);
  if (res.atEdge) console.log('Warning: one of these rates is at the edge of the range tested; widen the sweep before trusting it.');
  if (res.clamped.length) console.log(`Note: some combinations hit the allowed limit of ${res.clamped.join(', ')} and were capped.`);
  console.log('\nThe ranges are yours: the output only shows how much the answer moves inside them, not what will happen. P10 and P90 are the 10th and 90th percentile of the combinations drawn, not of real outcomes. "base" is your base assumption.');
}

module.exports = { printSample };
