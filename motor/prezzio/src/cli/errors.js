// Where a command line error is reported: what failed, what to try, where the help is.
// stdout stays empty and the exit code is 2 (bad usage, like grep or curl), so a script can tell it from a failure (1). The whole help text is not dumped: it buried the message.
const style = require('../style');
const { closest } = require('./suggest');

// fail(message, { hint, program }): hint is one extra line ("Did you mean ...?"); program names the help command; code is 2 unless the command itself failed
function fail(msg, { hint, program = 'prezzio', code = 2 } = {}) {
  if (msg) console.error(style.colorFor(process.stderr) ? style.red(msg) : msg);
  if (hint) console.error(hint);
  console.error(`Run '${program} --help' for the options.`);
  process.exit(code);
}

// "Did you mean --wtp?" for a mistyped word, or undefined when nothing is close
function suggestion(word, candidates, quote = false) {
  const c = closest(word, candidates);
  return c ? `Did you mean ${quote ? `'${c}'` : c}?` : undefined;
}

// The hint for an unknown option. --flag=value is a habit from other tools: here the value goes after a space.
function optionHint(flag, known) {
  const eq = flag.indexOf('=');
  if (/^--segments?$/.test(eq > 2 ? flag.slice(0, eq) : flag)) return 'Market segments do not go on the command line: put them in a JSON file and use --config FILE.json (see examples/market.json)';
  if (eq > 2 && known.includes(flag.slice(0, eq))) return `Write the value after a space: ${flag.slice(0, eq)} ${flag.slice(eq + 1)}`;
  return suggestion(flag, known);
}

// A word that starts with a dash and a letter is an option; "-5" is still a number
const looksLikeOption = a => a.startsWith('--') || /^-[A-Za-z]/.test(a);

// A badly written number ("49,5", "1,000", "$49", "S/49", "49abc"), not a mistyped command: it starts with a digit,
// or with a currency sign and then a digit. A word that starts with a letter ("sweep2") is still a command.
const looksLikeNumber = w => /^(?:S\/)?[^A-Za-z]*\d/.test(w);

module.exports = { fail, suggestion, optionHint, looksLikeOption, looksLikeNumber };
