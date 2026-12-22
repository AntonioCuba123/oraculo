// Cruce de dos supuestos: mueve A y B a la vez en una rejilla de 5 x 5 (-2d, -d, 0, +d, +2d, con d = --delta)
// y mide la utilidad y el optimo en cada combinacion.
//
// Es una rejilla de escenarios, no de probabilidades: no dice cuales combinaciones son mas probables.
// Con un umbral del usuario marca las celdas que no lo cumplen.

const { variar, resumir, MOVIBLES, DELTA } = require('./sensibilidad');
const { num } = require('./args');
const { cumple } = require('./umbral');

const MULTIPLOS = [-2, -1, 0, 1, 2];

// "rmax,funding" -> ['rmax', 'funding']. Dos supuestos distintos de los que se pueden mover en ese comando.
function parsearCruce(tipo, texto) {
  const validos = MOVIBLES[tipo];
  const partes = String(texto).split(',').map((x) => x.trim());
  if (partes.length !== 2 || partes.some((p) => !validos.includes(p)) || partes[0] === partes[1]) {
    throw new Error(`--cruce debe ser dos supuestos distintos, separados por coma. Para ${tipo}: ${validos.join(', ')} (recibido: ${texto})`);
  }
  return partes;
}

// La rejilla llega a +/-2*delta: debe seguir por debajo de 100% para que ningun supuesto llegue a 0 o a negativo.
function validarDeltaCruce(delta) {
  if (!(2 * delta < 1)) throw new Error('Con --cruce, --delta debe ser menor que 50 (la rejilla llega a 2 veces el delta)');
}

// simular: (tipo, opts) => resultado de prezzio. umbral: opcional, objeto de lib/umbral.parsear.
function calcular(tipo, opts, simular, [a, b], delta = DELTA, umbral) {
  validarDeltaCruce(delta);
  const celdas = MULTIPLOS.map((i) => MULTIPLOS.map((j) => {
    const o = variar(variar(opts, a, 1 + i * delta), b, 1 + j * delta);
    const r = resumir(tipo, simular(tipo, o));
    return { ...r, ...(umbral && { cumple: cumple(umbral, r.utilidad) }) };
  }));
  // lgd es una fraccion: si esta en el cruce y la rejilla la pasa de 1, se topa en 1
  const topado = [a, b].includes('lgd') && num(opts, 'lgd') * (1 + 2 * delta) > 1;
  const centro = celdas[2][2];
  return {
    a, b, delta, multiplos: MULTIPLOS, celdas, base: centro,
    ...(umbral && { umbral, cumplen: celdas.flat().filter((c) => c.cumple).length, total: celdas.flat().length }),
    ...(topado && { topado })
  };
}

module.exports = { calcular, parsearCruce, validarDeltaCruce, MULTIPLOS };
