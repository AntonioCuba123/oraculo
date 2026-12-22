// Traduce al castellano lo que imprime la linea de comandos, solo cuando el idioma es es (--lang es, PREZZIO_LANG o el sistema).
// Se engancha a console.log (stdout) y console.error (stderr) y cambia cada linea por la primera regla que encaje;
// el codigo de los comandos sigue escribiendo ingles, asi que el ingles sale identico. json y csv no se traducen nunca.
const lang = require('./lang');
const { LINES, SUFFIXES } = require('./es-results');
const { IMPACT, CHECK, LEARN, TIPS, ERRORS, CREDIT } = require('./es-more');
const REST = require('./es-rest');
const { ERRORS_MORE } = require('./es-errors');

const RULES = [...LINES, ...IMPACT, ...CHECK, ...LEARN, ...REST.LEARN_REST, ...REST.EXPERIMENT, ...REST.SURVEY, ...REST.SEASONS, ...REST.RIVAL, ...TIPS, ...ERRORS, ...ERRORS_MORE, ...CREDIT, ...REST.CREDIT_MORE];
const ALL_SUFFIXES = [...SUFFIXES, ...REST.SUFFIXES];

function translateLine(line) {
  let out = line;
  for (const [re, to] of RULES) {
    if (re.test(line)) { out = line.replace(re, to); break; }
  }
  if (out === line) {
    // "archivo.csv: mensaje": traduce el mensaje y deja el prefijo
    const m = /^([^\s:][^:\s]*): (.+)$/.exec(line);
    if (m) { const rest = translateLine(m[2]); if (rest !== m[2]) out = `${m[1]}: ${rest}`; }
  }
  for (const [re, to] of ALL_SUFFIXES) out = out.replace(re, to);
  return out;
}

const translate = text => String(text).split('\n').map(translateLine).join('\n');

let installed = false;
const state = { stdout: true };

// Idempotente. stdout se puede apagar despues (setStdout(false)) cuando el formato resulta ser json o csv.
function install() {
  if (installed || lang.current() !== 'es') return;
  installed = true;
  const log = console.log.bind(console), err = console.error.bind(console);
  const wrap = (fn, on) => (...args) => (on() && args.length === 1 && typeof args[0] === 'string' ? fn(translate(args[0])) : fn(...args));
  console.log = wrap(log, () => state.stdout);
  console.error = wrap(err, () => true);
}

const setStdout = on => { state.stdout = on; };

module.exports = { install, setStdout, translate, translateLine };
