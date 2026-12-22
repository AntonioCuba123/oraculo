// Language of the text the command line prints: --lang es|en, then PREZZIO_LANG, then the system language (LC_ALL, LC_MESSAGES, LANG).
// Spanish when the choice starts with "es", English otherwise. Help, results, tips, errors and lessons change; json and csv never do (see i18n.js).
const LANGS = ['es', 'en'];

function fromEnv(env = process.env) {
  const raw = env.PREZZIO_LANG || env.LC_ALL || env.LC_MESSAGES || env.LANG || '';
  return /^es/i.test(raw) ? 'es' : 'en';
}

// The value after --lang, or undefined; a bad or missing value is reported by consume()
function fromArgs(argv) {
  const i = argv.indexOf('--lang');
  return i >= 0 && LANGS.includes(argv[i + 1]) ? argv[i + 1] : undefined;
}

let chosen;
function current() {
  if (chosen === undefined) chosen = fromArgs(process.argv.slice(2)) || fromEnv();
  return chosen;
}

// Removes --lang X from the arguments (like --no-color); fail(msg, extra) reports a bad value
function consume(args, fail) {
  const out = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] !== '--lang') { out.push(args[i]); continue; }
    const v = args[++i];
    if (v === undefined) fail('Missing value for --lang');
    if (!LANGS.includes(v)) fail(`--lang must be es or en (got "${v}")`);
  }
  return out;
}

module.exports = { current, consume, fromEnv, LANGS };
