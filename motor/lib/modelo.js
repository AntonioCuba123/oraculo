// Parametros del modelo de tasa que el reporte muestra aparte de los supuestos de negocio.
//
// Los valores por defecto se leen del codigo de prezzio (no se copian aqui). Son supuestos del simulador,
// no datos de la cartera de quien usa oraculo: el reporte dice cuales vinieron del usuario y cuales no.

const { money } = require('./formato');

const pc = (v) => `${(Number(v) * 100).toFixed(0)}%`;

// Se pueden dar con --opcion o en el preset (ver OPCIONALES en lib/fuentes/prezzio.js).
const AJUSTABLES = [
  { clave: 'amount', def: 'amount', etiqueta: 'Monto del prestamo', fmt: money },
  { clave: 'term', def: 'termMonths', etiqueta: 'Plazo (cuotas mensuales)', fmt: (v) => `${v} meses` },
  { clave: 'opex', def: 'opexPerLoan', etiqueta: 'Costo operativo por prestamo', fmt: money },
  { clave: 'rho', def: 'rho', etiqueta: 'Seleccion adversa, rho (0 a 1: cuanto va junto mayor riesgo con mayor tolerancia a la tasa)', fmt: String },
  { clave: 'pd-sigma', def: 'pdSigma', etiqueta: 'Dispersion de la PD entre postulantes', fmt: String },
  { clave: 'pd-sensitivity', def: 'pdSensitivity', etiqueta: 'Alza relativa de la PD por cada +10 puntos de tasa sobre la tasa de referencia', fmt: String }
];

// Fijos del modelo: oraculo no los cambia.
const FIJOS = [
  { def: 'rateRef', etiqueta: 'Tasa a la que se observa tu PD', fmt: pc },
  { def: 'maxPd', etiqueta: 'Politica de aprobacion', fmt: (v) => (Number(v) >= 1 ? 'aprueba a todos los postulantes' : `rechaza a quien tenga PD sobre ${pc(v)}`) },
  { def: 'numAgents', etiqueta: 'Postulantes simulados por replica', fmt: String },
  { def: 'repeatProb', etiqueta: 'Clientes que vuelven a pedir otro prestamo', fmt: (v) => (Number(v) > 0 ? pc(v) : 'ninguno') },
  { def: 'prepayRate', etiqueta: 'Prepago anual', fmt: (v) => (Number(v) > 0 ? pc(v) : 'ninguno') },
  { def: 'discountRate', etiqueta: 'Descuento de flujos en el tiempo', fmt: (v) => (Number(v) > 0 ? pc(v) : 'ninguno') }
];

const ORIGEN = { tuyo: 'tuyo', defecto: 'defecto de prezzio, no es dato tuyo', fijo: 'fijo en prezzio' };

// Devuelve { filas: [{ etiqueta, valor, origen }], usanDefecto: N }.
function parametros(opts, defectos) {
  const filas = [];
  let usanDefecto = 0;
  for (const p of AJUSTABLES) {
    if (opts[p.clave] !== undefined) {
      filas.push({ etiqueta: p.etiqueta, valor: p.fmt(Number(opts[p.clave])), origen: ORIGEN.tuyo });
    } else if (defectos && defectos[p.def] !== undefined) {
      filas.push({ etiqueta: p.etiqueta, valor: p.fmt(defectos[p.def]), origen: ORIGEN.defecto });
      usanDefecto++;
    } else {
      filas.push({ etiqueta: p.etiqueta, valor: 'no pude leer el valor por defecto de prezzio', origen: ORIGEN.defecto });
      usanDefecto++;
    }
  }
  for (const p of FIJOS) {
    const v = defectos && defectos[p.def] !== undefined ? p.fmt(defectos[p.def]) : 'no pude leerlo de prezzio';
    filas.push({ etiqueta: p.etiqueta, valor: v, origen: ORIGEN.fijo });
  }
  return { filas, usanDefecto };
}

function lineas(opts, defectos) {
  const { filas, usanDefecto } = parametros(opts, defectos);
  const L = ['--- Parametros del modelo (no son supuestos de negocio obligatorios) ---'];
  filas.forEach((f) => L.push(`- ${f.etiqueta}: ${f.valor} [${f.origen}]`));
  if (usanDefecto > 0) {
    L.push('Aviso: los marcados "defecto de prezzio" son supuestos del simulador, no datos de tu cartera, y cambian la utilidad en soles. ' +
      'Dalos con --amount, --term, --opex, --rho, --pd-sigma y --pd-sensitivity, o en el preset.');
  }
  L.push('');
  return { lineas: L, usanDefecto };
}

module.exports = { parametros, lineas, AJUSTABLES, FIJOS };
