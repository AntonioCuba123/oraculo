// Adaptador de prezzio: ejecuta su CLI (repo Node.js aparte, sin dependencias) y devuelve el JSON.
//
// Los supuestos de negocio no tienen valor por defecto: los da quien ejecuta (ver lib/args.js `requerir`).
// prezzio compara escenarios con clientes sinteticos; no predice ventas ni defaults.

const childProcess = require('child_process'); // se llama como childProcess.execFileSync para que las pruebas puedan detectar si se ejecuta prezzio
const fs = require('fs');
const path = require('path');
const { num, pair } = require('../args');

const PREZZIO_ROOT = process.env.PREZZIO_ROOT || path.join(__dirname, '..', '..', 'prezzio');

// Supuestos obligatorios por tipo de simulacion.
const SUPUESTOS = {
  precio: ['min', 'max', 'wtp', 'cost'],
  tasa: ['min', 'max', 'funding', 'lgd', 'rmax', 'pd']
};

// Parametros del modelo que no son supuestos de negocio obligatorios: si no los das, prezzio usa su valor por defecto.
// El reporte los muestra siempre y dice cual vino de ti y cual es el defecto de prezzio.
// En precio son supuestos de negocio opcionales (costo fijo, clientes potenciales, recurrencia): si no los das, no se calculan.
const OPCIONALES = {
  precio: ['fixed-cost', 'market-size', 'churn', 'horizon', 'cac'],
  tasa: ['amount', 'term', 'opex', 'rho', 'pd-sigma', 'pd-sensitivity']
};

// Valida los opcionales de precio antes de simular (prezzio exige --churn para --horizon y --cac).
function validarOpcionalesPrecio(opts) {
  const dado = (k) => opts[k] !== undefined;
  OPCIONALES.precio.filter(dado).forEach((k) => num(opts, k));
  if (dado('fixed-cost') && num(opts, 'fixed-cost') < 0) throw new Error('--fixed-cost no puede ser negativo');
  if (dado('market-size') && num(opts, 'market-size') <= 0) throw new Error('--market-size debe ser mayor que 0');
  if (dado('churn')) {
    const c = num(opts, 'churn');
    if (c <= 0 || c > 1) throw new Error('--churn es la fraccion mensual de clientes que se van: debe ser mayor que 0 y como maximo 1 (0.05 = 5% al mes)');
  }
  if (dado('horizon')) {
    const h = num(opts, 'horizon');
    if (!Number.isInteger(h) || h < 1 || h > 600) throw new Error('--horizon debe ser un numero entero de meses entre 1 y 600');
  }
  if (dado('cac') && num(opts, 'cac') < 0) throw new Error('--cac no puede ser negativo');
  if ((dado('horizon') || dado('cac')) && !dado('churn')) throw new Error('--horizon y --cac necesitan --churn: el modelo de valor en el tiempo parte de la fuga mensual');
}

// Argumentos del CLI de prezzio para un barrido de precio (los opcionales solo si el usuario los dio).
function argumentosPrecio(opts, runs, seed, perRun = []) {
  validarFuenteWtp(opts);
  validarOpcionalesPrecio(opts);
  const wtp = opts['wtp-file'] !== undefined
    // prezzio corre con su propia carpeta de trabajo: la ruta debe ser absoluta
    ? ['--wtp-file', path.resolve(opts['wtp-file']), ...(opts['wtp-col'] !== undefined ? ['--wtp-col', String(opts['wtp-col'])] : []), ...(opts.survey !== undefined ? ['--survey', opts.survey] : [])]
    : ['--wtp', pair(opts, 'wtp').join(',')];
  const opcionales = OPCIONALES.precio.filter((k) => opts[k] !== undefined).flatMap((k) => [`--${k}`, String(num(opts, k))]);
  return ['sweep', String(num(opts, 'min')), String(num(opts, 'max')),
    ...wtp, '--cost', String(num(opts, 'cost')), ...opcionales, '--runs', runs, '--seed', seed, ...perRun];
}

// Fuente de la disposicion a pagar en precio: un rango supuesto (--wtp) o respuestas observadas (--wtp-file).
// Solo se acepta una. Son opciones de precio; no se validan como numeros.
const FUENTE_WTP = ['wtp', 'wtp-file', 'wtp-col', 'survey'];
const ENCUESTAS = ['gabor-granger', 'van-westendorp'];

function validarFuenteWtp(opts) {
  const dado = (k) => opts[k] !== undefined;
  if (dado('wtp') && dado('wtp-file')) throw new Error('Usa --wtp (rango supuesto) o --wtp-file (respuestas observadas), no las dos');
  if (!dado('wtp') && !dado('wtp-file')) throw new Error('Falta la disposicion a pagar: --wtp MIN,MAX o --wtp-file ARCHIVO. No hay valor por defecto.');
  if ((dado('wtp-col') || dado('survey')) && !dado('wtp-file')) throw new Error('--wtp-col y --survey necesitan --wtp-file');
  if (dado('survey') && !ENCUESTAS.includes(opts.survey)) throw new Error(`--survey debe ser ${ENCUESTAS.join(' o ')} (recibido: ${opts.survey})`);
  if (dado('survey') && dado('wtp-col')) throw new Error('--wtp-col no aplica con --survey: las columnas son las preguntas de la encuesta');
  if (dado('wtp-file') && !fs.existsSync(path.resolve(opts['wtp-file']))) throw new Error(`No existe el archivo de --wtp-file: ${opts['wtp-file']}`);
}

const RUNS_POR_DEFECTO = { precio: '100', tasa: '20' };

function ejecutar(script, args) {
  let out;
  try {
    out = childProcess.execFileSync(process.execPath, [path.join(PREZZIO_ROOT, 'src', script), ...args, '--format', 'json', '-q'], {
      cwd: PREZZIO_ROOT, encoding: 'utf8', timeout: 180000, stdio: ['ignore', 'pipe', 'pipe']
    });
  } catch (e) {
    const msg = String(e.stderr || '').trim().split('\n').filter((l) => l && !l.startsWith('Run \'prezzio')).join(' ');
    throw new Error(msg ? `prezzio rechazo la simulacion: ${msg}` : e.message);
  }
  return JSON.parse(out.trim());
}

// tipo: 'precio' | 'tasa'. Devuelve el JSON de prezzio.
// extra.perRun: pide a prezzio el resultado de cada replica (--per-run), para calcular probabilidades.
function simular(tipo, opts, extra = {}) {
  const runs = opts.runs || RUNS_POR_DEFECTO[tipo];
  const seed = opts.seed || '1';
  const perRun = extra.perRun ? ['--per-run'] : [];
  if (tipo === 'precio') return ejecutar('cli.js', argumentosPrecio(opts, runs, seed, perRun));
  return ejecutar('credit-cli.js', argumentosTasa(opts, runs, seed, perRun));
}

// Argumentos de `prezzio learn`: aprende la disposicion a pagar de resultados reales. observaciones: [{ price, buyers, total }].
function argumentosAprender(opts, observaciones) {
  const [w0, w1] = pair(opts, 'wtp');
  const min = num(opts, 'min');
  const max = num(opts, 'max');
  if (max <= min) throw new Error('--max debe ser mayor que --min');
  const extra = [];
  if (opts['prior-sd'] !== undefined) {
    if (num(opts, 'prior-sd') <= 0) throw new Error('--prior-sd debe ser mayor que 0');
    extra.push('--prior-sd', String(num(opts, 'prior-sd')));
  }
  if (opts.step !== undefined) {
    const paso = num(opts, 'step');
    if (paso <= 0) throw new Error('--step debe ser mayor que 0');
    if (Math.floor((max - min) / paso + 1e-9) + 1 > 40) throw new Error('--step: aprender predice como maximo 40 precios; sube el paso');
    extra.push('--step', String(paso));
  }
  return ['learn', String(min), String(max), '--wtp', `${w0},${w1}`, '--cost', String(num(opts, 'cost')),
    '--observed', observaciones.map((o) => `${o.price}:${o.buyers}/${o.total}`).join(','), ...extra, '--seed', opts.seed || '1'];
}

function aprender(opts, observaciones) {
  return ejecutar('cli.js', argumentosAprender(opts, observaciones));
}

// Argumentos del CLI de prezzio para una simulacion de tasa (los opcionales solo si el usuario los dio).
function argumentosTasa(opts, runs, seed, perRun = []) {
  const [r0, r1] = pair(opts, 'rmax');
  const opcionales = OPCIONALES.tasa.filter((k) => opts[k] !== undefined).flatMap((k) => [`--${k}`, String(num(opts, k))]);
  return [String(num(opts, 'min')), String(num(opts, 'max')),
    '--funding', String(num(opts, 'funding')), '--lgd', String(num(opts, 'lgd')),
    '--rmax', `${r0},${r1}`, '--pd', String(num(opts, 'pd')), ...opcionales, '--runs', runs, '--seed', seed, ...perRun];
}

// Valores por defecto del modelo de tasa de prezzio, leidos de su codigo (no se copian aqui para que no se desfasen).
// Devuelve undefined si no se pueden leer: el reporte lo dice en vez de inventar valores.
function defectosTasa() {
  try {
    return require(path.join(PREZZIO_ROOT, 'src', 'credit.js')).DEFAULTS;
  } catch (e) {
    return undefined;
  }
}

module.exports = { simular, argumentosTasa, argumentosPrecio, argumentosAprender, aprender, validarOpcionalesPrecio, validarFuenteWtp, FUENTE_WTP, defectosTasa, SUPUESTOS, OPCIONALES, RUNS_POR_DEFECTO, PREZZIO_ROOT };
