// Busqueda de productos en climarket por el conector MCP (JSON-RPC sobre HTTP): tool market_search.
//
// El conector lee los precios ya indexados en la base de climarket (rapido, ~1 s) y no escribe nada.
// La clave se lee solo de CLIMARKET_API_KEY y nunca se imprime ni se incluye en mensajes de error.
// URL: CLIMARKET_MCP.
// Cada llamada consume cuota del plan de la clave (en el plan free son pocas por dia).

const { leerTimeoutMs } = require('./climarket');

const MCP_POR_DEFECTO = '';
const PAISES = ['PE', 'AR', 'BR', 'MX', 'CO', 'CL'];
const LIMITE_MAXIMO = 50; // tope que aplica el conector
const DIAS_MAXIMO = 365; // tope del historial en el conector
const EXPORT_DIAS_MAXIMO = 90; // topes de market_export en el conector
const EXPORT_LIMITE_MAXIMO = 1000;

function validar({ consulta, pais, limite }) {
  if (typeof consulta !== 'string' || !consulta.trim()) throw new Error('Falta la consulta (--consulta "texto del producto")');
  if (pais !== undefined && !PAISES.includes(String(pais).toUpperCase())) {
    throw new Error(`--pais debe ser uno de ${PAISES.join(', ')} (recibido: ${pais})`);
  }
  if (limite !== undefined) {
    const n = Number(limite);
    if (!Number.isInteger(n) || n < 1 || n > LIMITE_MAXIMO) throw new Error(`--limite debe ser un entero entre 1 y ${LIMITE_MAXIMO} (recibido: ${limite})`);
  }
}

// Llama una herramienta del conector y devuelve el JSON que entrega. Nunca incluye la clave en los errores.
async function llamar(herramienta, args) {
  const key = process.env.CLIMARKET_API_KEY;
  if (!key) throw new Error('CLIMARKET_API_KEY no esta definida');
  const timeoutMs = leerTimeoutMs();
  const url = process.env.CLIMARKET_MCP || MCP_POR_DEFECTO;
  const cuerpo = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: herramienta, arguments: args } });
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      signal: AbortSignal.timeout(timeoutMs),
      headers: { 'content-type': 'application/json; charset=utf-8', accept: 'application/json', authorization: `Bearer ${key}` },
      body: cuerpo
    });
  } catch (e) {
    throw new Error(`sin conexion con climarket (${e.name === 'TimeoutError' ? 'tiempo agotado' : 'red'})`);
  }
  if (res.status === 401 || res.status === 403) throw new Error(`climarket rechazo la clave (HTTP ${res.status})`);
  if (res.status === 429) throw new Error('climarket limito las consultas de tu plan (HTTP 429): espera o usa un plan con mas cuota');
  if (!res.ok) throw new Error(`climarket respondio HTTP ${res.status}`);
  let rpc;
  try {
    rpc = await res.json();
  } catch (e) {
    throw new Error('climarket no devolvio un JSON valido');
  }
  if (rpc.error) throw new Error(`climarket devolvio un error: ${String((rpc.error && rpc.error.message) || 'sin detalle').slice(0, 200)}`);
  const texto = rpc.result && Array.isArray(rpc.result.content) && rpc.result.content[0] && rpc.result.content[0].text;
  if (typeof texto !== 'string') throw new Error('climarket no devolvio contenido');
  let datos;
  try {
    datos = JSON.parse(texto);
  } catch (e) {
    throw new Error(`climarket respondio algo que no es JSON: ${texto.slice(0, 120)}`);
  }
  if (rpc.result.isError || datos.error) {
    if (datos.error === 'rate_limited') {
      throw new Error(`climarket limito las consultas de tu plan (${datos.scope === 'daily' ? 'tope diario' : 'tope por minuto'}): espera o usa un plan con mas cuota`);
    }
    if (datos.error === 'export_not_allowed') throw new Error('el plan de tu clave de climarket no permite market_export (se necesita Starter o superior)');
    throw new Error(`climarket devolvio un error: ${String(datos.error || texto).slice(0, 200)}`);
  }
  return datos;
}

// Devuelve { query, total, results } tal como lo entrega market_search.
async function buscar({ consulta, pais, limite, linea }) {
  validar({ consulta, pais, limite });
  const args = { query: consulta.trim(), limit: limite === undefined ? LIMITE_MAXIMO : Number(limite) };
  if (pais !== undefined) args.country = String(pais).toUpperCase();
  if (linea !== undefined) args.line = String(linea);
  const datos = await llamar('market_search', args);
  if (!Array.isArray(datos.results)) throw new Error('climarket no devolvio una lista de resultados');
  return { query: datos.query || args.query, total: datos.results.length, results: datos.results };
}

// Exporta filas de la tabla de precios (market_export): una sola llamada, hasta EXPORT_LIMITE_MAXIMO filas de los
// ultimos EXPORT_DIAS_MAXIMO dias, las mas recientes primero. Pide un plan Starter o superior.
async function exportar({ dias, pais, linea, tienda, limite }) {
  const d = Number(dias);
  if (!Number.isInteger(d) || d < 1 || d > EXPORT_DIAS_MAXIMO) throw new Error(`--dias debe ser un entero entre 1 y ${EXPORT_DIAS_MAXIMO} en modo export (recibido: ${dias})`);
  const n = Number(limite);
  if (!Number.isInteger(n) || n < 1 || n > EXPORT_LIMITE_MAXIMO) throw new Error(`--limite debe ser un entero entre 1 y ${EXPORT_LIMITE_MAXIMO} (recibido: ${limite})`);
  if (pais !== undefined && !PAISES.includes(String(pais).toUpperCase())) throw new Error(`--pais debe ser uno de ${PAISES.join(', ')} (recibido: ${pais})`);
  const args = { days: d, limit: n, format: 'json' };
  if (pais !== undefined) args.country = String(pais).toUpperCase();
  if (linea !== undefined) args.line = String(linea);
  if (tienda !== undefined) args.store = String(tienda);
  const datos = await llamar('market_export', args);
  if (!Array.isArray(datos.data)) throw new Error('climarket no devolvio filas');
  return { total: datos.data.length, truncated: datos.truncated === true, filters: datos.filters || {}, rows: datos.data };
}

// Historial de precios de un product_id (tabla price_history de climarket): { product_id, days, points, history }.
async function historial({ productId, dias }) {
  if (typeof productId !== 'string' || !productId.trim()) throw new Error('Falta el product_id');
  const d = Number(dias);
  if (!Number.isInteger(d) || d < 1 || d > DIAS_MAXIMO) throw new Error(`--dias debe ser un entero entre 1 y ${DIAS_MAXIMO} (recibido: ${dias})`);
  const datos = await llamar('market_price_history', { product_id: productId.trim(), days: d });
  if (!Array.isArray(datos.history)) throw new Error('climarket no devolvio un historial');
  return { product_id: String(datos.product_id || productId), days: datos.days || d, points: datos.history.length, history: datos.history };
}

module.exports = { buscar, historial, exportar, llamar, PAISES, DIAS_MAXIMO, EXPORT_DIAS_MAXIMO, EXPORT_LIMITE_MAXIMO, LIMITE_MAXIMO, MCP_POR_DEFECTO };
