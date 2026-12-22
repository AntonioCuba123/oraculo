// Adaptador de climarket: Basket Stress Index (BSI) de un pais, en vivo con snapshot como respaldo.
//
// En vivo: GET {CLIMARKET_API}/v1/intel/basket-stress?country=PE&enveloped=false
//          con "Authorization: Bearer <CLIMARKET_API_KEY>".
// La clave solo se lee de la variable de entorno CLIMARKET_API_KEY. Nunca se imprime, se guarda ni se
// incluye en mensajes de error.
//
// Resultado: un Dato (ver lib/dato.js) con id 'climarket_bsi_<PAIS>', valor = indice, unidad 'indice' y extras:
//   pais, disclaimer, baselineSource, sinBaseline.
// procedencia.modo = 'vivo' | 'snapshot'.
// sinBaseline = true cuando climarket no tiene historial de 30 dias: el indice vale 100 por construccion
// y NO significa que el mercado este estable.

const fs = require('fs');
const { crearDato, crearProcedencia } = require('../dato');

const API_BASE = process.env.CLIMARKET_API || '';
const TIMEOUT_POR_DEFECTO_MS = 30000;

// Tiempo maximo de espera. Se lee en cada llamada para poder cambiarlo con CLIMARKET_TIMEOUT_MS
// (entero entre 1000 y 120000). El endpoint puede tardar unos 12 s con la base de datos en frio.
function leerTimeoutMs() {
  const crudo = process.env.CLIMARKET_TIMEOUT_MS;
  if (crudo === undefined || crudo === '') return TIMEOUT_POR_DEFECTO_MS;
  const n = Number(crudo);
  if (!Number.isInteger(n) || n < 1000 || n > 120000) {
    throw new Error('CLIMARKET_TIMEOUT_MS debe ser un entero entre 1000 y 120000 (milisegundos)');
  }
  return n;
}

async function cargarVivo(pais) {
  const key = process.env.CLIMARKET_API_KEY;
  if (!key) throw new Error('CLIMARKET_API_KEY no esta definida');
  const timeoutMs = leerTimeoutMs();
  const url = `${API_BASE}/v1/intel/basket-stress?country=${encodeURIComponent(pais)}&enveloped=false`;
  let res;
  try {
    res = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { accept: 'application/json', authorization: `Bearer ${key}` }
    });
  } catch (e) {
    // El mensaje de fetch no incluye cabeceras, pero se reduce a lo minimo por precaucion.
    throw new Error(`sin conexion con climarket (${e.name === 'TimeoutError' ? 'tiempo agotado' : 'red'})`);
  }
  if (res.status === 401 || res.status === 403) throw new Error(`climarket rechazo la clave (HTTP ${res.status})`);
  if (!res.ok) throw new Error(`climarket respondio HTTP ${res.status}`);
  const d = await res.json();
  if (typeof d.basket_stress_index !== 'number') {
    throw new Error('climarket no devolvio un indice numerico (sin datos para ese pais)');
  }
  const hoy = new Date().toISOString().slice(0, 10);
  return crearDato({
    id: `climarket_bsi_${d.country || pais}`,
    nombre: `Basket Stress Index ${d.country || pais}`,
    valor: d.basket_stress_index,
    unidad: 'indice',
    fecha: hoy,
    pais: d.country || pais,
    disclaimer: 'Basado en el item indexado mas barato por producto; no es el IPC oficial.',
    baselineSource: d.baseline_source || null,
    sinBaseline: d.baseline_source === 'current_fallback',
    procedencia: crearProcedencia({ fuente: 'climarket API /v1/intel/basket-stress', modo: 'vivo', obtenidoEn: new Date().toISOString() })
  });
}

function cargarSnapshot(file) {
  if (!fs.existsSync(file)) {
    throw new Error(`No existe el snapshot de climarket: ${file}. Consulta market_basket_stress (PE) y guardalo ahi, o usa --guardar-snapshot con la clave.`);
  }
  const s = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (typeof s.basket_stress_index !== 'number' || !s.fecha_consulta) {
    throw new Error(`${file} debe traer basket_stress_index (numero) y fecha_consulta`);
  }
  return crearDato({
    id: `climarket_bsi_${s.country || 'PE'}`,
    nombre: `Basket Stress Index ${s.country || 'PE'}`,
    valor: s.basket_stress_index,
    unidad: 'indice',
    fecha: s.fecha_consulta,
    pais: s.country || 'PE',
    disclaimer: s.disclaimer || '',
    baselineSource: s.baseline_source || null,
    sinBaseline: s.baseline_source === 'current_fallback',
    procedencia: crearProcedencia({ fuente: s.fuente || 'snapshot local', modo: 'snapshot', obtenidoEn: s.fecha_consulta })
  });
}

// modo: 'auto' (vivo con respaldo snapshot), 'vivo' (falla si no hay respuesta) o 'snapshot'.
async function cargarBsi(opts = {}) {
  const modo = opts.modo || 'auto';
  const pais = opts.pais || 'PE';
  const avisos = [];

  if (modo !== 'snapshot') {
    try {
      const vivo = await cargarVivo(pais);
      return { bsi: vivo, avisos };
    } catch (e) {
      if (modo === 'vivo') throw new Error(`climarket en vivo no disponible: ${e.message}`);
      avisos.push(`climarket en vivo no disponible (${e.message}); se usa el snapshot.`);
    }
  }
  return { bsi: cargarSnapshot(opts.snapshot), avisos };
}

// Guarda un resultado en vivo como snapshot (solo si vino de la API y tiene baseline valido).
function guardarSnapshot(bsi, file) {
  if (bsi.procedencia.modo !== 'vivo') throw new Error('Solo se guarda un snapshot si el dato vino en vivo.');
  if (bsi.sinBaseline) throw new Error('No se guarda: climarket no tenia baseline de 30 dias (el indice no es informativo).');
  fs.writeFileSync(file, JSON.stringify({
    country: bsi.pais,
    basket_stress_index: bsi.valor,
    baseline_source: bsi.baselineSource,
    disclaimer: bsi.disclaimer,
    fecha_consulta: bsi.fecha,
    fuente: bsi.procedencia.fuente
  }, null, 2) + '\n');
}

module.exports = { cargarBsi, guardarSnapshot, API_BASE, leerTimeoutMs };
