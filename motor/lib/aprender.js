// Resultados reales para aprender la disposicion a pagar (comando aprender, sobre `prezzio learn`).
//
// Se leen de --observado "PRECIO:COMPRARON/TOTAL,..." o de un CSV de cotizaciones (--cotizaciones).
// Todo lo da quien ejecuta: oraculo no trae datos ni valores por defecto.

const fs = require('fs');
const path = require('path');

const RESULTADOS = { ganada: true, perdida: false };
const SIN_RESPUESTA = new Set(['sin-respuesta', 'sin_respuesta', 'sinrespuesta']);

function validar(o, donde) {
  if (!Number.isFinite(o.price) || o.price <= 0) throw new Error(`${donde}: el precio debe ser un numero mayor que 0`);
  if (!Number.isInteger(o.total) || o.total <= 0) throw new Error(`${donde}: el total debe ser un entero mayor que 0`);
  if (!Number.isInteger(o.buyers) || o.buyers < 0 || o.buyers > o.total) throw new Error(`${donde}: los compradores deben ser un entero entre 0 y el total`);
}

// "49:184/200,69:116/200" -> [{ price, buyers, total }]
function parsearObservado(texto) {
  const items = String(texto).trim().split(/[,\s]+/).filter(Boolean);
  if (!items.length) throw new Error('--observado esta vacio: usa "PRECIO:COMPRARON/TOTAL,..." (por ejemplo "49:31/200")');
  const vistos = new Set();
  return items.map((item) => {
    const m = /^(\d+(?:\.\d+)?):(\d+)\/(\d+)$/.exec(item);
    if (!m) throw new Error(`--observado: "${item}" no es PRECIO:COMPRARON/TOTAL (por ejemplo "49:31/200")`);
    const o = { price: Number(m[1]), buyers: Number(m[2]), total: Number(m[3]) };
    validar(o, `--observado "${item}"`);
    if (vistos.has(o.price)) throw new Error(`--observado: el precio ${o.price} esta repetido; junta sus resultados en un solo item`);
    vistos.add(o.price);
    return o;
  }).sort((a, b) => a.price - b.price);
}

// CSV con columnas precio y resultado (ganada | perdida | sin-respuesta). Agrupa por precio.
// Las cotizaciones sin respuesta se excluyen: no se sabe si el cliente aceptaba o no.
function leerCotizaciones(ruta) {
  const abs = path.resolve(ruta);
  if (!fs.existsSync(abs)) throw new Error(`No existe el archivo de --cotizaciones: ${ruta}`);
  const lineas = fs.readFileSync(abs, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim() !== '');
  if (!lineas.length) throw new Error(`${ruta} esta vacio`);
  const cab = lineas[0].split(',').map((c) => c.trim().toLowerCase());
  const iP = cab.indexOf('precio');
  const iR = cab.indexOf('resultado');
  if (iP < 0 || iR < 0) throw new Error(`${ruta}: la primera linea debe tener las columnas "precio" y "resultado" (encontre: ${cab.join(', ')})`);
  const porPrecio = new Map();
  const resumen = { ganadas: 0, perdidas: 0, sinRespuesta: 0 };
  lineas.slice(1).forEach((linea, i) => {
    const celdas = linea.split(',').map((c) => c.trim());
    const donde = `${ruta}, linea ${i + 2}`;
    const precio = Number(celdas[iP]);
    if (!Number.isFinite(precio) || precio <= 0) throw new Error(`${donde}: precio no valido (${celdas[iP]})`);
    const res = String(celdas[iR] || '').toLowerCase();
    if (SIN_RESPUESTA.has(res)) { resumen.sinRespuesta++; return; }
    if (!(res in RESULTADOS)) throw new Error(`${donde}: resultado no valido (${celdas[iR]}). Usa ganada, perdida o sin-respuesta`);
    const g = porPrecio.get(precio) || { price: precio, buyers: 0, total: 0 };
    g.total++;
    if (RESULTADOS[res]) { g.buyers++; resumen.ganadas++; } else resumen.perdidas++;
    porPrecio.set(precio, g);
  });
  const observaciones = [...porPrecio.values()].sort((a, b) => a.price - b.price);
  if (!observaciones.length) throw new Error(`${ruta}: no hay cotizaciones con resultado ganada o perdida`);
  return { observaciones, resumen };
}

// Devuelve { observaciones, origen: { tipo, ruta?, resumen? } }. Exige una sola fuente.
function cargarObservaciones(opts) {
  const dado = (k) => opts[k] !== undefined;
  if (dado('observado') && dado('cotizaciones')) throw new Error('Usa --observado o --cotizaciones, no las dos');
  if (!dado('observado') && !dado('cotizaciones')) throw new Error('Faltan los resultados reales: --observado "PRECIO:COMPRARON/TOTAL,..." o --cotizaciones ARCHIVO.csv. No hay valores por defecto.');
  if (dado('observado')) return { observaciones: parsearObservado(opts.observado), origen: { tipo: 'observado' } };
  const { observaciones, resumen } = leerCotizaciones(opts.cotizaciones);
  return { observaciones, origen: { tipo: 'cotizaciones', ruta: opts.cotizaciones, resumen } };
}

module.exports = { parsearObservado, leerCotizaciones, cargarObservaciones };
