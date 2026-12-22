// Probabilidades entre replicas, a partir de los resultados por replica de prezzio (--per-run).
//
// Miden cuanto varia el resultado entre replicas del simulador con los MISMOS supuestos. No miden la
// incertidumbre sobre los supuestos ni lo que pasaria en el mundo real. Las replicas comparten los mismos
// postulantes o clientes en cada punto, asi que la comparacion entre dos puntos es pareada.

const { resumir } = require('./sensibilidad');

const TOL = 1e-6;
const MIN_REPLICAS = 30;

// Une el resultado de prezzio en una rejilla comun: [{ x, valores: [utilidad por replica] }].
// x esta en la unidad del reporte: precio, o tasa en %. Devuelve null si el resultado no trae perRun.
function rejilla(tipo, result) {
  if (tipo === 'precio') {
    const pts = (result.points || []).filter((p) => p.perRun && p.perRun.expectedProfit);
    if (!pts.length || pts.length !== result.points.length) return null;
    return pts.map((p) => ({ x: p.price, valores: p.perRun.expectedProfit }));
  }
  const m = result.perRun && result.perRun.profitPerApplicant;
  if (!m || !m.length || !result.rows) return null;
  return result.rows.map((r, i) => ({ x: r.rate * 100, valores: m.map((fila) => fila[i]) }));
}

const parte = (valores, cond) => valores.filter(cond).length / valores.length;
const media = (v) => v.reduce((a, b) => a + b, 0) / v.length;

// opts: { actual?: numero (precio o tasa en %), umbral?: objeto de lib/umbral.parsear }
// Devuelve null si el resultado no trae resultados por replica.
function calcular(tipo, result, { actual, umbral } = {}) {
  const g = rejilla(tipo, result);
  if (!g) return null;
  const optimoX = resumir(tipo, result).optimo;
  const iOpt = g.findIndex((p) => Math.abs(p.x - optimoX) < TOL);
  if (iOpt < 0) return null;
  const opt = g[iOpt];
  const n = opt.valores.length;

  const salida = {
    replicas: n,
    optimoX,
    pPositiva: parte(opt.valores, (v) => v > 0),
    // En que parte de las replicas el optimo del promedio es tambien el mejor punto de esa replica
    pMejorEnReplica: opt.valores.filter((v, r) => g.every((p) => v >= p.valores[r] - 1e-12)).length / n
  };

  if (actual !== undefined) {
    const iAct = g.findIndex((p) => Math.abs(p.x - actual) < TOL);
    if (iAct < 0) {
      const xs = g.map((p) => p.x);
      throw new Error(`--actual ${actual} no esta entre los puntos probados (de ${Math.min(...xs)} a ${Math.max(...xs)}). ` +
        'Usa un valor de la rejilla o ajusta --min, --max y el paso.');
    }
    const act = g[iAct];
    salida.actual = {
      x: actual,
      esElOptimo: iAct === iOpt,
      pSupera: parte(opt.valores, (v, r) => v > act.valores[r]),
      diferenciaMedia: media(opt.valores) - media(act.valores)
    };
  }
  if (umbral) {
    salida.pUmbral = parte(opt.valores, (v) => (umbral.estricto ? v > umbral.min : v >= umbral.min));
  }
  return salida;
}

module.exports = { calcular, rejilla, MIN_REPLICAS };
