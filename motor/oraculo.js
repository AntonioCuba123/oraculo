// Comandos de ORACULO incluidos en el kit: precio, tasa, aprender, planes, experimento y entrevistar. El arranque es ../oraculo.js.

const path = require('path');
const { parseArgs, requerir, elegir, num } = require('./lib/args');
const { SUPUESTOS, OPCIONALES, FUENTE_WTP, simular, aprender, defectosTasa, validarOpcionalesPrecio, validarFuenteWtp } =require('./lib/fuentes/prezzio');
const { cargarIndicadores } = require('./lib/fuentes/finko');
const { cargarBsi, guardarSnapshot } = require('./lib/fuentes/climarket');
const sensibilidad = require('./lib/sensibilidad');
const umbral = require('./lib/umbral');
const competenciaMod = require('./lib/competencia');
const presetMod = require('./lib/preset');
const probabilidad = require('./lib/probabilidad');
const cruceMod = require('./lib/cruce');
const escenariosMod = require('./lib/escenarios');
const precioTasa = require('./lib/reportes/precio-tasa');
const aprenderMod = require('./lib/aprender');
const planesMod = require('./lib/planes');
const experimentoMod = require('./lib/experimento');
const entrevistarMod = require('./lib/entrevistar');
const ayuda = require('./lib/ayuda');
const voz = require('./lib/voz');
const graficos = require('./lib/graficos');
const negocio = require('./lib/negocio');
const foto = require('./lib/resumen');
const reporteAprender = require('./lib/reportes/aprender');

const SNAPSHOT_BSI = path.join(__dirname, 'datos', 'climarket-bsi.json');

const OPCIONES_SIMULACION = ['runs', 'seed', 'finko', 'finko-data', 'climarket', 'bsi', 'guardar-snapshot', 'sensibilidad', 'delta', 'cruce', 'escenarios', 'umbral', 'preset', 'actual', 'grafico', 'detalle'];

const SUPUESTOS_APRENDER = ['min', 'max', 'wtp', 'cost'];
const OPCIONES_APRENDER = [...SUPUESTOS_APRENDER, 'observado', 'cotizaciones', 'prior-sd', 'step', 'seed', 'preset', 'grafico'];

const COMANDOS = {
  precio: { opciones: [...new Set([...SUPUESTOS.precio, ...FUENTE_WTP, ...OPCIONALES.precio, ...competenciaMod.OPCIONES_CLI, ...OPCIONES_SIMULACION, ...negocio.CRITERIOS, 'voz'])], ejecutar: (opts) => ejecutarSimulacion('precio', opts) },
  tasa: { opciones: [...SUPUESTOS.tasa, ...OPCIONALES.tasa, ...OPCIONES_SIMULACION], ejecutar: (opts) => ejecutarSimulacion('tasa', opts) },
  aprender: { opciones: OPCIONES_APRENDER, ejecutar: ejecutarAprender },
  planes: { opciones: planesMod.OPCIONES, ejecutar: async (opts) => planesMod.construir(opts) },
  experimento: { opciones: experimentoMod.OPCIONES, ejecutar: async (opts) => experimentoMod.construir(opts, { simular, aprender }) },
  entrevistar: { opciones: entrevistarMod.OPCIONES, ejecutar: async (opts) => entrevistarMod.construir(opts) }
};

async function ejecutarSimulacion(tipo, opcionesCli) {
  let opts = opcionesCli;
  let infoPreset;
  if (opcionesCli.preset !== undefined) {
    const r = presetMod.aplicar(opcionesCli, presetMod.cargar(opcionesCli.preset, tipo, [...new Set([...SUPUESTOS[tipo], ...OPCIONALES[tipo], ...(tipo === 'precio' ? [...FUENTE_WTP, ...competenciaMod.OPCIONES] : [])])]));
    opts = r.opts;
    infoPreset = { ruta: opcionesCli.preset, delPreset: r.delPreset, sobrescritas: r.sobrescritas };
  }
  // En precio la disposicion a pagar puede venir de --wtp (rango) o de --wtp-file (respuestas observadas)
  requerir(opts, tipo === 'precio' ? SUPUESTOS[tipo].filter((k) => k !== 'wtp') : SUPUESTOS[tipo]);
  if (tipo === 'precio') {
    validarFuenteWtp(opts); // falla antes de simular
    if (opts['wtp-file'] !== undefined && (opts.sensibilidad || opts.cruce !== undefined || opts.escenarios)) {
      throw new Error('--sensibilidad, --cruce y --escenarios mueven la disposicion a pagar como rango: no se pueden usar con --wtp-file. Usa --wtp con un rango.');
    }
  }
  OPCIONALES[tipo].filter((k) => opts[k] !== undefined).forEach((k) => num(opts, k)); // falla antes de simular
  if (tipo === 'precio') validarOpcionalesPrecio(opts); // falla antes de simular
  const competencia = tipo === 'precio' ? competenciaMod.preparar(opts) : undefined; // falla antes de simular
  const umbralDef = opts.umbral !== undefined ? umbral.parsear(opts.umbral) : undefined; // falla antes de simular
  const modoFinko = elegir(opts, 'finko', ['auto', 'vivo', 'local'], 'auto');
  const modoClimarket = elegir(opts, 'climarket', ['auto', 'vivo', 'snapshot'], 'auto');
  const archivoSnapshot = opts.bsi || SNAPSHOT_BSI;

  const finko = await cargarIndicadores(precioTasa.FINKO_IDS, { modo: modoFinko, dir: opts['finko-data'] });
  const { bsi, avisos: avisosClimarket } = await cargarBsi({ modo: modoClimarket, snapshot: archivoSnapshot });
  if (opts['guardar-snapshot']) {
    guardarSnapshot(bsi, archivoSnapshot);
    avisosClimarket.push(`Snapshot del BSI actualizado en ${archivoSnapshot}.`);
  }
  if (opts.delta !== undefined && !opts.sensibilidad && opts.cruce === undefined && !opts.escenarios) throw new Error('--delta solo se usa con --sensibilidad, --cruce o --escenarios');
  const delta = opts.delta !== undefined ? sensibilidad.parsearDelta(opts.delta) : undefined; // falla antes de simular
  const par = opts.cruce !== undefined ? cruceMod.parsearCruce(tipo, opts.cruce) : undefined; // falla antes de simular
  if (par) cruceMod.validarDeltaCruce(delta === undefined ? sensibilidad.DELTA : delta);
  negocio.leerCriterios(opts); // falla antes de simular
  const actual = opts.actual !== undefined ? num(opts, 'actual') : undefined; // falla antes de simular
  const result = simular(tipo, opts, { perRun: true });
  const sens = opts.sensibilidad ? sensibilidad.calcular(tipo, opts, simular, delta) : undefined;
  const prob = probabilidad.calcular(tipo, result, { actual, umbral: umbralDef });
  const cru = par ? cruceMod.calcular(tipo, opts, simular, par, delta, umbralDef) : undefined;
  const esc = opts.escenarios ? escenariosMod.calcular(tipo, opts, simular, delta, umbralDef) : undefined;
  const umb = umbralDef ? umbral.evaluar(umbralDef, tipo, result, sens) : undefined;
  const reporte = precioTasa.construir({ tipo, opts, result, finko, bsi, avisosClimarket, sensibilidad: sens, umbral: umb, preset: infoPreset, probabilidad: prob, cruce: cru, escenarios: esc, competencia, defectos: tipo === 'tasa' ? defectosTasa() : undefined });
  if (opts.voz) {
    const mejor = result.best.profit;
    const conNeta = opts['fixed-cost'] !== undefined && opts['market-size'] !== undefined;
    voz.preparar(voz.frasesPrecio({ precio: mejor.price, neta: conNeta ? mejor.expectedProfit * num(opts, 'market-size') - num(opts, 'fixed-cost') : undefined }));
  }
  if (opts.detalle && !opts.grafico) throw new Error('--detalle se usa junto con --grafico');
  if (!opts.grafico) return reporte;
  const g = graficos.precioTasa({ tipo, opts, result, simular, defectos: tipo === 'tasa' ? defectosTasa() : undefined });
  // Si pediste otros analisis del reporte, se muestran: la gran foto va primero y el detalle despues
  const detalle = Boolean(opts.detalle || sens || cru || esc || umb || competencia);
  const enBorde = tipo === 'precio' ? result.best.profit.price <= num(opts, 'min') || result.best.profit.price >= num(opts, 'max') : result.optimumAtEdge;
  const avisos = [...(g.resumen.notaClientes ? [g.resumen.notaClientes.replace('Clientes:', 'en clientes perdidos')] : []),
    ...(enBorde ? [`${tipo === 'precio' ? 'el mejor precio' : 'la mejor tasa'} cae en el borde del rango probado: amplialo.`] : [])];
  const cabeza = foto.armar({ ...g.resumen, avisos, detalle });
  return detalle ? `${cabeza}\n\n${reporte}\n${g.texto}` : cabeza;
}

async function ejecutarAprender(opcionesCli) {
  let opts = opcionesCli;
  if (opcionesCli.preset !== undefined) {
    opts = presetMod.aplicar(opcionesCli, presetMod.cargar(opcionesCli.preset, 'aprender', [...OPCIONES_APRENDER.filter((k) => k !== 'preset')])).opts;
  }
  requerir(opts, SUPUESTOS_APRENDER);
  const { observaciones, origen } = aprenderMod.cargarObservaciones(opts); // falla antes de simular
  const result = aprender(opts, observaciones);
  const reporte = reporteAprender.construir({ opts, result, origen });
  return opts.grafico ? `${reporte}\n${graficos.aprender(result)}` : reporte;
}

async function main(argv) {
  if (ayuda.pedida(argv)) return console.log(ayuda.construir(argv, COMANDOS));
  const [cmd, ...resto] = argv;
  const comando = COMANDOS[cmd];
  if (!comando) {
    throw new Error(`Comando desconocido: ${cmd || '(ninguno)'}. Comandos: ${Object.keys(ayuda.COMANDOS).join(', ')}. Escribe oraculo --help.`);
  }
  const opts = parseArgs(resto, comando.opciones);
  console.log(await comando.ejecutar(opts));
  voz.soltar();
}

module.exports = { main, COMANDOS };
