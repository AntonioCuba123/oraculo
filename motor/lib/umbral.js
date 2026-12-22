// Umbral de decision: una condicion que define quien ejecuta sobre la utilidad en el optimo.
//
// Oraculo solo dice si se cumple o no; no elige el umbral ni recomienda un valor.
// La utilidad es la del optimo de una simulacion (una semilla): no es un nivel de confianza.

const { resumir, etiquetaDelta } = require('./sensibilidad');

const FORMAS = 'utilidad-positiva | utilidad-minima=N';

function parsear(texto) {
  if (texto === 'utilidad-positiva') return { min: 0, estricto: true, texto: 'utilidad mayor que 0' };
  const m = /^utilidad-minima=(-?\d+(?:\.\d+)?)$/.exec(String(texto));
  if (m) return { min: Number(m[1]), estricto: false, texto: `utilidad de al menos ${m[1]}` };
  throw new Error(`--umbral no reconocido: ${texto}. Formas validas: ${FORMAS}`);
}

const cumple = (umbral, utilidad) => (umbral.estricto ? utilidad > umbral.min : utilidad >= umbral.min);

// sensibilidad: opcional, resultado de sensibilidad.calcular. Si no cumple, lista que movimientos de +/-delta lo lograrian.
function evaluar(umbral, tipo, result, sensibilidad) {
  const base = resumir(tipo, result);
  const ok = cumple(umbral, base.utilidad);
  const salida = { umbral, base, cumple: ok, margen: base.utilidad - umbral.min, alternativas: null };
  if (!ok && sensibilidad) {
    const d = etiquetaDelta(sensibilidad.delta);
    salida.alternativas = [];
    sensibilidad.filas.forEach((f) => {
      if (cumple(umbral, f.bajo.utilidad)) salida.alternativas.push({ clave: f.clave, cambio: `-${d}%`, utilidad: f.bajo.utilidad });
      if (cumple(umbral, f.alto.utilidad)) salida.alternativas.push({ clave: f.clave, cambio: `+${d}%`, utilidad: f.alto.utilidad });
    });
  }
  return salida;
}

module.exports = { parsear, evaluar, cumple, FORMAS };
