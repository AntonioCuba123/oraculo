// Lectura de negocio de los graficos: que pasa, que implica y que comprobar. Son reglas sobre las cifras de la
// simulacion; no deciden por nadie. Los criterios (colchon, meses, perdida) los escribe quien ejecuta: no hay defectos.

const { money, f1 } = require('./formato');
const { num } = require('./args');

const CRITERIOS = ['colchon-min', 'recuperar-en', 'perdida-max'];

function leerCriterios(opts) {
  const dados = CRITERIOS.filter((k) => opts[k] !== undefined);
  if (dados.length && !opts.grafico) throw new Error(`${dados.map((k) => '--' + k).join(', ')} se usa junto con --grafico`);
  const c = {};
  dados.forEach((k) => {
    const v = num(opts, k);
    if (k === 'recuperar-en' ? !Number.isInteger(v) || v < 1 || v > 600 : v < 0 || v > 100) {
      throw new Error(k === 'recuperar-en' ? '--recuperar-en es un numero entero de meses entre 1 y 600' : `--${k} es un porcentaje entre 0 y 100 (30 = 30%)`);
    }
    c[k] = v;
  });
  return c;
}

const PRUEBAS = {
  wtp: ['lo que pagan', 'ofrece el precio a 10 personas que no te conozcan, o intenta una preventa'],
  'lo que valoran': ['lo que valoran', 'muestra los planes con sus precios a 10 clientes posibles y anota cual eligen'],
  cost: ['el costo unitario', 'cotiza tus insumos y mide cuanto te cuesta de verdad atender una venta'],
  'costo de atender': ['el costo de atender', 'mide cuanto te cuesta atender a 5 clientes reales'],
  'market-size': ['el numero de clientes potenciales', 'cuenta cuantos hay de verdad donde puedes llegar'],
  'clientes potenciales': ['el numero de clientes potenciales', 'cuenta cuantos hay de verdad donde puedes llegar'],
  'fixed-cost': ['el gasto fijo', 'suma recibos, sueldos y contratos de un mes completo'],
  'gasto fijo': ['el gasto fijo', 'suma recibos, sueldos y contratos de un mes completo'],
  rmax: ['la tasa que aceptan', 'ofrece la tasa a postulantes reales y anota quien acepta'],
  pd: ['la probabilidad de no pago', 'revisa tu historial de impagos o el de una cartera parecida'],
  lgd: ['lo que se pierde si no pagan', 'revisa cuanto recuperaste de los prestamos no pagados'],
  funding: ['el costo de fondos', 'confirma por escrito la tasa de quien te presta']
};
const nombre = (k) => (PRUEBAS[k] ? PRUEBAS[k][0] : k);
const prueba = (k) => (PRUEBAS[k] ? PRUEBAS[k][1] : `comprueba el dato ${k} antes de decidir`);

// Parte un texto en lineas de ancho fijo, con sangria despues de la etiqueta.
function parrafo(etiqueta, texto, ancho = 90) {
  const lineas = [];
  let actual = '';
  texto.split(' ').forEach((p) => {
    if (actual && (actual + ' ' + p).length > ancho - etiqueta.length) { lineas.push(actual); actual = p; } else actual = actual ? `${actual} ${p}` : p;
  });
  lineas.push(actual);
  return lineas.map((l, i) => (i ? ' '.repeat(etiqueta.length) : etiqueta) + l);
}

const lectura = (pasa, implica, comprueba) => [
  ...parrafo('  Que pasa    : ', pasa), ...parrafo('  Que implica : ', implica), ...parrafo('  Comprueba   : ', comprueba)];

// valor: lo que dio la simulacion (undefined si no se pudo medir); bien: si cumple el criterio.
function revisar(criterios, clave, texto, valor, bien, falta) {
  if (criterios[clave] === undefined) return { texto: `${texto}: no diste --${clave}, no se califica` };
  if (valor === undefined) return { texto: `${texto}: no se puede revisar, ${falta}` };
  return { texto: `${texto}: ${bien(criterios[clave]) ? 'CUMPLE' : 'NO CUMPLE'}` };
}

function colchon(criterios, pct) {
  const exige = criterios['colchon-min'];
  return revisar(criterios, 'colchon-min', `Colchon sobre el equilibrio ${pct === undefined ? '' : `${f1(pct)}% `}${exige === undefined ? '' : `(pides ${exige}%)`}`.trim(), pct, (m) => pct >= m, 'faltan gasto fijo y clientes potenciales').texto;
}

function recuperacion(criterios, mes, hayPlazo) {
  const exige = criterios['recuperar-en'];
  const que = !hayPlazo ? '' : mes === null ? 'no se recupera en el plazo ' : `se recupera en el mes ${mes} `;
  return revisar(criterios, 'recuperar-en', `Caja ${que}${exige === undefined ? '' : `(pides ${exige} meses)`}`.trim(), hayPlazo ? mes : undefined, (m) => mes !== null && mes <= m, 'falta --churn (y en precio, --market-size)').texto;
}

function perdida(criterios, pct, cambio) {
  const exige = criterios['perdida-max'];
  return revisar(criterios, 'perdida-max', `Clientes que se pierden ${cambio}${pct === undefined ? '' : `: ${f1(pct)}%`}${exige === undefined ? '' : ` (aceptas ${exige}%)`}`, pct, (m) => pct <= m, 'no hay un cambio que comparar').texto;
}

// Cierre: la decision en juego, el riesgo principal, la primera prueba y los criterios de quien ejecuta.
function paraDecidir({ decision, riesgo, clave, criterios, pregunta }) {
  return ['', '=== PARA DECIDIR ===', ...parrafo('Decision en juego : ', decision), ...parrafo('Riesgo principal  : ', riesgo),
    ...parrafo('Primera prueba    : ', clave ? prueba(clave) : 'consigue el dato que menos conoces'),
    'Tus criterios:', ...criterios.flatMap((c) => parrafo('  - ', c)),
    ...parrafo('Antes de cerrar   : ', pregunta),
    'Son cifras de una simulacion con tus supuestos: la decision es tuya.'];
}

const soles = (v) => money(v);

module.exports = { CRITERIOS, leerCriterios, lectura, parrafo, colchon, recuperacion, perdida, paraDecidir, nombre, prueba, soles };
