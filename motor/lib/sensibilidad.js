// Analisis de sensibilidad: mueve cada supuesto +/- delta, uno a la vez, y mide el cambio en la utilidad.
//
// No mide incertidumbre real: solo ordena los supuestos por cuanto mueve el resultado.
// Es una regla de lectura, no una recomendacion.

const { num, pair } = require('./args');

const DELTA = 0.1;

// --delta llega en % (20 = mover +/-20%). Devuelve la fraccion (0.2). Debe estar entre 0 y 100, sin incluirlos:
// con 100 un supuesto bajaria a 0 y con mas de 100 a un valor negativo.
function parsearDelta(texto) {
  const n = Number(texto);
  if (texto === undefined || String(texto).trim() === '' || !Number.isFinite(n) || n <= 0 || n >= 100) {
    throw new Error(`--delta debe ser un numero mayor que 0 y menor que 100, en % (recibido: ${texto})`);
  }
  return n / 100;
}

// Etiqueta del delta en %, sin decimales de mas: 0.1 -> "10", 0.025 -> "2.5".
const etiquetaDelta = (delta) => String(Number((delta * 100).toFixed(2)));

// Supuestos que se mueven por tipo. Los rangos de busqueda (min, max) no se mueven.
const MOVIBLES = {
  precio: ['wtp', 'cost'],
  tasa: ['funding', 'lgd', 'pd', 'rmax']
};

// Devuelve una copia de opts con el supuesto `clave` multiplicado por `factor`.
function variar(opts, clave, factor) {
  const o = { ...opts };
  if (clave === 'wtp' || clave === 'rmax') {
    const [a, b] = pair(opts, clave);
    o[clave] = `${a * factor},${b * factor}`;
  } else {
    let v = num(opts, clave) * factor;
    if (clave === 'lgd') v = Math.min(v, 1);
    o[clave] = String(v);
  }
  return o;
}

// Resultado de una simulacion reducido a lo comparable: optimo y utilidad en el optimo.
function resumir(tipo, result) {
  if (tipo === 'precio') {
    const p = result.best.profit;
    return { optimo: p.price, utilidad: p.expectedProfit };
  }
  const o = result.optimalByProfit;
  return { optimo: o.rate * 100, utilidad: o.profitPerApplicant };
}

// simular: (tipo, opts) => resultado de prezzio. Se inyecta para poder probar sin ejecutar prezzio.
// Devuelve { base, filas } con las filas ordenadas de mayor a menor efecto.
function calcular(tipo, opts, simular, delta = DELTA) {
  const base = resumir(tipo, simular(tipo, opts));
  const filas = MOVIBLES[tipo].map((clave) => {
    const bajo = resumir(tipo, simular(tipo, variar(opts, clave, 1 - delta)));
    const alto = resumir(tipo, simular(tipo, variar(opts, clave, 1 + delta)));
    // lgd es una fraccion: no puede pasar de 1. Si el movimiento al alza la topa, se avisa en el reporte.
    const topado = clave === 'lgd' && num(opts, 'lgd') * (1 + delta) > 1;
    return { clave, bajo, alto, efecto: Math.abs(alto.utilidad - bajo.utilidad), ...(topado && { topado }) };
  });
  filas.sort((a, b) => b.efecto - a.efecto);
  return { base, filas, delta };
}

module.exports = { calcular, variar, resumir, parsearDelta, etiquetaDelta, MOVIBLES, DELTA };
