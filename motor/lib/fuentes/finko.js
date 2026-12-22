// Adaptador de finko: API publica en vivo (https://finko.fyi) con los CSV de finko-publico como respaldo.
//
// Cada indicador devuelto es un Dato (ver lib/dato.js) con su procedencia:
//   modo 'vivo' (API) o 'local' (CSV). Nada se mezcla sin avisar: si un indicador cae al respaldo,
//   su procedencia.modo lo dice y el reporte lo imprime.
//   extra: variacion12m { valor, unidad } cuando la fuente la da o se puede calcular.
//
// Limite de la API: 60 consultas por minuto por IP. Este adaptador usa una sola consulta (/panorama).

const fs = require('fs');
const path = require('path');
const { crearDato, crearProcedencia } = require('../dato');

const API_BASE = process.env.FINKO_API || 'https://finko.fyi';
const DEFAULT_DATA_DIR = process.env.FINKO_DATA || path.join(__dirname, '..', '..', '..', 'datos');
const TIMEOUT_MS = 10000;

async function getJson(url, timeoutMs = TIMEOUT_MS) {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} en ${url}`);
  return res.json();
}

// --- modo vivo ---

async function cargarVivo(ids) {
  const d = await getJson(`${API_BASE}/api/v1/panorama`);
  const todos = {};
  for (const grupo of Object.values(d.grupos || {})) {
    for (const x of grupo) todos[x.id] = x;
  }
  const obtenidoEn = new Date().toISOString();
  const items = {};
  for (const id of ids) {
    const x = todos[id];
    if (!x || !x.ultimo) continue;
    items[id] = crearDato({
      id,
      nombre: x.nombre,
      unidad: x.unidad,
      valor: x.ultimo.valor,
      fecha: x.ultimo.fecha,
      variacion12m: x.variacion_12m ? { valor: x.variacion_12m.valor, unidad: x.variacion_12m.unidad } : null,
      procedencia: crearProcedencia({ fuente: x.fuente, cita: x.cita, modo: 'vivo', obtenidoEn })
    });
  }
  return items;
}

// --- modo local (respaldo) ---

function leerSerieLocal(dir, id) {
  const file = path.join(dir, `${id}.csv`);
  if (!fs.existsSync(file)) return null;
  const rows = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).slice(1)
    .map((l) => { const [, date, , value] = l.split(','); return { date, value: Number(value) }; })
    .filter((r) => r.date && Number.isFinite(r.value))
    .sort((a, b) => a.date.localeCompare(b.date));
  return rows.length ? rows : null;
}

function valorHaceMeses(rows, meses) {
  const last = rows[rows.length - 1];
  const d = new Date(`${last.date}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() - meses);
  const objetivo = d.toISOString().slice(0, 10);
  const previos = rows.filter((r) => r.date <= objetivo);
  return previos.length ? previos[previos.length - 1] : null;
}

function cargarLocal(ids, dir) {
  const items = {};
  for (const id of ids) {
    const rows = leerSerieLocal(dir, id);
    if (!rows) continue;
    let meta = {};
    const metaFile = path.join(dir, `${id}.meta.json`);
    if (fs.existsSync(metaFile)) meta = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
    const last = rows[rows.length - 1];
    const ref = valorHaceMeses(rows, 12);
    const unidad = meta.unit || null;
    const esPorcentual = unidad === '%';
    const fuente = meta.source || 'finko-publico (CSV local)';
    items[id] = crearDato({
      id,
      nombre: meta.name || id,
      unidad,
      valor: last.value,
      fecha: last.date,
      // En series ya expresadas en % la variacion es en puntos; en niveles es relativa.
      variacion12m: ref
        ? (esPorcentual
          ? { valor: last.value - ref.value, unidad: 'pp' }
          : { valor: ((last.value / ref.value) - 1) * 100, unidad: '%' })
        : null,
      procedencia: crearProcedencia({
        fuente,
        cita: `${meta.name || id}, fuente ${meta.source || 'n/d'}; copia local de finko-publico generada el ${meta.generated_at || 'n/d'}.`,
        modo: 'local',
        obtenidoEn: meta.generated_at || null
      })
    });
  }
  return items;
}

// --- API publica del adaptador ---

// modo: 'auto' (vivo con respaldo local), 'vivo' (falla si no hay red) o 'local'.
async function cargarIndicadores(ids, opts = {}) {
  const modo = opts.modo || 'auto';
  const dir = opts.dir || DEFAULT_DATA_DIR;
  const avisos = [];
  let items = {};

  if (modo !== 'local') {
    try {
      items = await cargarVivo(ids);
    } catch (e) {
      if (modo === 'vivo') throw new Error(`finko en vivo no disponible: ${e.message}`);
      avisos.push(`finko en vivo no respondio (${e.message}); se usan los CSV locales.`);
    }
  }

  const faltan = ids.filter((id) => !items[id]);
  if (faltan.length) {
    if (modo === 'vivo') throw new Error(`finko en vivo no devolvio: ${faltan.join(', ')}`);
    const locales = cargarLocal(faltan, dir);
    Object.assign(items, locales);
    if (modo === 'auto' && Object.keys(locales).length && !avisos.length) {
      avisos.push(`Indicadores tomados del respaldo local: ${Object.keys(locales).join(', ')}.`);
    }
  }

  const sinDato = ids.filter((id) => !items[id]);
  if (sinDato.length) throw new Error(`Sin datos de finko para: ${sinDato.join(', ')} (ni en vivo ni en ${dir}).`);

  return { items, avisos };
}

module.exports = { cargarIndicadores, API_BASE };
