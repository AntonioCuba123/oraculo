// Formato comun de dato de oraculo.
//
// Todo dato que entra a un reporte viene de un adaptador y lleva su procedencia:
//   {
//     id, nombre, valor, unidad, fecha,         // el dato y la fecha de la observacion (AAAA-MM-DD)
//     procedencia: { fuente, cita, modo, obtenidoEn, edadDias },
//     ...extras propios de la fuente
//   }
//
// modo:
//   vivo      consultado a la fuente ahora mismo
//   local     copia local (por ejemplo los CSV de finko-publico)
//   snapshot  consulta guardada con fecha
//   corrida   resultado guardado de un modelo (abs)
//
// crearDato falla si falta la procedencia: un adaptador no puede entregar un dato sin decir de donde viene.

const MODOS = ['vivo', 'local', 'snapshot', 'corrida'];

// Dias enteros desde una fecha (AAAA-MM-DD o ISO completo). null si no hay fecha.
function edadDias(iso, ahora = Date.now()) {
  if (!iso) return null;
  const t = Date.parse(String(iso).length === 10 ? `${iso}T00:00:00Z` : iso);
  if (!Number.isFinite(t)) throw new Error(`Fecha no valida: ${iso}`);
  return Math.floor((ahora - t) / 86400000);
}

function crearProcedencia({ fuente, cita = null, modo, obtenidoEn = null }) {
  if (!fuente || typeof fuente !== 'string') throw new Error('La procedencia necesita "fuente"');
  if (!MODOS.includes(modo)) throw new Error(`Modo de procedencia no valido: ${modo} (validos: ${MODOS.join(', ')})`);
  return { fuente, cita, modo, obtenidoEn, edadDias: edadDias(obtenidoEn) };
}

function crearDato({ id, nombre, valor, unidad = null, fecha, procedencia, ...extra }) {
  if (!id || typeof id !== 'string') throw new Error('Un dato necesita "id"');
  if (typeof valor !== 'number' || !Number.isFinite(valor)) throw new Error(`El dato ${id} necesita un "valor" numerico`);
  if (!fecha || !/^\d{4}-\d{2}-\d{2}/.test(fecha)) throw new Error(`El dato ${id} necesita "fecha" AAAA-MM-DD (recibido: ${fecha})`);
  if (!procedencia || !MODOS.includes(procedencia.modo) || !procedencia.fuente) {
    throw new Error(`El dato ${id} necesita procedencia (fuente y modo)`);
  }
  return { id, nombre: nombre || id, valor, unidad, fecha: fecha.slice(0, 10), procedencia, ...extra };
}

const etiqueta = (d) => `[${d.procedencia.modo}]`;

module.exports = { MODOS, edadDias, crearProcedencia, crearDato, etiqueta };
