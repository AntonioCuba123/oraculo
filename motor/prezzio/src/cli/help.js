// Help beyond `prezzio --help`: `prezzio help [command]`, the short help of a bare `prezzio`, and --version.
// Everything is derived from the one USAGE text of each language, so there is nothing to keep in sync by hand.
const style = require('../style');
const { fail, suggestion } = require('./errors');
const lang = require('./lang');

const TEXTS = { en: require('./usage'), es: require('./usage-es') };
const HEADER = /^[A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ0-9 &/,'():-]+$/;

// { HEADER: [non-empty lines] } of the help text
function sections(text) {
  const out = {};
  let current = null;
  for (const line of text.split('\n')) {
    if (HEADER.test(line)) { current = line; out[current] = []; }
    else if (current && line !== '') out[current].push(line);
  }
  return out;
}

// "  prezzio sweep 20 100 ..." -> "sweep"; "  prezzio 49" and "  prezzio <price>" are not commands
const wordOf = line => (line.match(/^\s+prezzio ([a-z][a-z-]*)(?:\s|$)/) || [])[1];

// The help of one language: the full text, its sections, its examples
function textOf(code = lang.current()) {
  const t = TEXTS[code] || TEXTS.en;
  const S = sections(t.USAGE);
  return { ...t, S, examples: [...S[t.LABELS.examples], ...(S[t.LABELS.more] || [])] };
}

function commandNames(code) {
  const t = textOf(code);
  const names = new Set();
  for (const line of [...t.S[t.LABELS.commands], ...t.examples]) { const w = wordOf(line); if (w) names.add(w); }
  return [...names];
}

// What one command uses: its line in COMMANDS, its examples, and the options the help marks with "(command)"
function commandHelp(name, code) {
  const t = textOf(code);
  const L = t.LABELS;
  const notOptions = [L.commands, L.examples, L.more, L.docs];
  const synopsis = t.S[L.commands].filter(l => wordOf(l) === name);
  const examples = t.examples.filter(l => wordOf(l) === name);
  const options = Object.entries(t.S).filter(([h]) => !notOptions.includes(h)).flatMap(([, lines]) => lines).filter(l => l.includes(`(${name})`));
  const out = [];
  if (synopsis.length) out.push(`${L.usage} ${synopsis[0].trim()}`, '');
  if (examples.length) out.push(L.examples, ...examples, '');
  if (options.length) out.push(L.options, ...options, '');
  out.push(L.every);
  return out.join('\n');
}

function conciseHelp(code) {
  const t = textOf(code);
  const docs = (t.USAGE.match(/https:\/\/\S+#readme/) || [])[0];
  return t.CONCISE.replace('{commands}', commandNames(code).filter(n => n !== 'help').join(', ')).replace('{docs}', docs);
}

function showHelp(name) {
  if (name === undefined || !Number.isNaN(Number(name))) {
    console.log(style.helpText(textOf().USAGE));
    process.exit(0);
  }
  const names = commandNames();
  if (!names.includes(name)) fail(`Unknown command: ${name}`, { hint: suggestion(name, names, true) });
  console.log(commandHelp(name));
  process.exit(0);
}

function showConciseHelp() {
  console.log(style.helpText(conciseHelp()));
  process.exit(0);
}

function showVersion() {
  console.log(`prezzio ${require('../../package.json').version}`);
  process.exit(0);
}

module.exports = { showHelp, showConciseHelp, showVersion, commandNames, commandHelp, conciseHelp, sections };
