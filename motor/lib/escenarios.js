// Escenarios extremos: mueve TODOS los supuestos a la vez, cada uno +/-delta, primero en contra (peor caso)
// y luego a favor (mejor caso). Suma un supuesto por vez, de mayor a menor efecto individual conocido, para
// ver cuanto aporta cada uno.
//
// El sentido "a favor" de cada supuesto es una regla del modelo, no un supuesto de negocio:
// mas disposicion a pagar o tasas aceptadas, o menos costo, fondeo, LGD o PD, mejoran la utilidad.
// Son escenarios armados con el delta elegido: no son el minimo ni el maximo posibles ni tienen probabilidad.

const { variar, resumir, MOVIBLES, DELTA } = require('./sensibilidad');
const { num } = require('./args');
const { cumple } = require('./umbral');

// +1: subir el supuesto mejora la utilidad. -1: bajarlo la mejora.
const SENTIDO_FAVORABLE = {
  precio: { wtp: 1, cost: -1 },
  tasa: { rmax: 1, funding: -1, lgd: -1, pd: -1 }
};

// Orden en que se suman los supuestos: el de la lista MOVIBLES, con rmax y wtp primero porque suelen pesar mas.
// Es un orden de presentacion: el aporte de cada supuesto depende de cuales se sumaron antes.
const ORDEN = { precio: ['wtp', 'cost'], tasa: ['rmax', 'funding', 'lgd', 'pd'] };

function recorrer(tipo, opts, simular, delta, signo, umbral) {
  let o = { ...opts };
  const pasos = [];
  let topado = false;
  for (const clave of ORDEN[tipo]) {
    // signo +1 = a favor, -1 = en contra
    const direccion = SENTIDO_FAVORABLE[tipo][clave] * signo;
    if (clave === 'lgd' && direccion > 0 && num(opts, 'lgd') * (1 + delta) > 1) topado = true;
    o = variar(o, clave, 1 + direccion * delta);
    const r = resumir(tipo, simular(tipo, o));
    pasos.push({ clave, direccion, ...r, ...(umbral && { cumple: cumple(umbral, r.utilidad) }) });
  }
  return { pasos, final: pasos[pasos.length - 1], ...(topado && { topado }) };
}

// simular: (tipo, opts) => resultado de prezzio. umbral: opcional, objeto de lib/umbral.parsear.
function calcular(tipo, opts, simular, delta = DELTA, umbral) {
  if (!MOVIBLES[tipo]) throw new Error(`--escenarios no aplica a ${tipo}`);
  const base = resumir(tipo, simular(tipo, opts));
  if (umbral) base.cumple = cumple(umbral, base.utilidad);
  return {
    delta, base, ...(umbral && { umbral }),
    peor: recorrer(tipo, opts, simular, delta, -1, umbral),
    mejor: recorrer(tipo, opts, simular, delta, 1, umbral)
  };
}

module.exports = { calcular, SENTIDO_FAVORABLE, ORDEN };
