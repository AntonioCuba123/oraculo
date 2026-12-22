// Entry point of the `prezzio` command line: parse, validate, dispatch to a command.
const { parseCommandLine } = require('./args');
const { buildContext } = require('./context');
const { fail } = require('./util');
const { suggestion, looksLikeNumber } = require('./errors');
const { showHelp, showConciseHelp } = require('./help');
const buildPrinters = require('./print');
const verifyTip = require('./tips');
const i18n = require('./i18n');

const COMMANDS = {
  survey: require('./commands/survey'),
  check: require('./commands/check'),
  impact: require('./commands/impact'),
  experiment: require('./commands/experiment'),
  learn: require('./commands/learn'),
  sweep: require('./commands/sweep'),
  practice: require('./commands/practice')
};

function run() {
  i18n.install();
  const { positional, opts, segments, seasons } = parseCommandLine();
  const first = positional[0];
  if (first === 'help') showHelp(positional[1]);
  if (first === undefined && Object.keys(opts).length === 0) showConciseHelp();
  if (first === undefined) fail('Give a price or a command.', { hint: 'For example: prezzio 49 --wtp 30,80   or   prezzio sweep 20 100   or   prezzio practice' });
  if (!Object.prototype.hasOwnProperty.call(COMMANDS, first) && !Number.isFinite(Number(first))) {
    if (looksLikeNumber(first)) fail(`The price must be a number greater than 0 (got "${first}")`, { hint: 'Write it as a plain number, for example 49 or 49.50' });
    fail(`Unknown command: ${first}`, { hint: suggestion(first, Object.keys(COMMANDS), true) });
  }
  if (opts['per-run'] && first !== 'sweep') fail('--per-run works with prezzio sweep <min> <max> --format json');
  if (seasons !== undefined && first !== 'sweep') fail('"seasons" in the config works with prezzio sweep <min> <max> (or a "sweep" key in the config)');
  const ctx = { ...buildContext({ positional, opts, segments }), seasons };
  if (ctx.format === 'json' || ctx.format === 'csv') i18n.setStdout(false);
  const printers = buildPrinters(ctx);
  try {
    const name = ctx.positional[0];
    const command = Object.prototype.hasOwnProperty.call(COMMANDS, name) ? COMMANDS[name] : require('./commands/price');
    command(ctx, printers);
    verifyTip(ctx);
  } catch (e) {
    if (e instanceof RangeError || e instanceof TypeError) fail(e.message);
    throw e;
  }
}

module.exports = { run };
