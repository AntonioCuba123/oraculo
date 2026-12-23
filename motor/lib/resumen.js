// Salida de --grafico en precio y planes: primero la respuesta (LA GRAN FOTO) y despues tres preguntas,
// cada una con uno o dos graficos y una sola lectura. El detalle completo se pide con --detalle.

const { f1 } = require('./formato');
const { parrafo, prueba } = require('./negocio');

// Iconos escritos como codigo: verde, rojo y blanco (sin calificar)
const ICONO = { si: '\u{1F7E2}', no: '\u{1F534}', sin: '\u{26AA}' };
const BARRA = '='.repeat(60);

// Criterios de quien ejecuta: [nombre, valor mostrado, pide, cumple]
function filasCriterios(criterios, { colchon, mesCaja, hayPlazo, perdida }) {
  const filas = [
    ['Colchon', colchon === undefined ? 'sin dato' : `${f1(colchon)}%`, 'colchon-min', (p) => `pides ${p}%`, colchon !== undefined, (p) => colchon >= p],
    ['Recuperacion', !hayPlazo ? 'sin dato' : mesCaja === null ? 'no llega' : `mes ${mesCaja}`, 'recuperar-en', (p) => `pides mes ${p}`, hayPlazo, (p) => mesCaja !== null && mesCaja <= p],
    ['Clientes', perdida === undefined ? 'sin dato' : `pierdes ${f1(perdida)}%`, 'perdida-max', (p) => `aceptas ${p}%`, perdida !== undefined, (p) => perdida <= p]
  ];
  return filas.map(([nombre, valor, clave, pide, hay, cumple]) => {
    const p = criterios[clave];
    const estado = p === undefined || !hay ? 'sin' : cumple(p) ? 'si' : 'no';
    return `  ${ICONO[estado]} ${nombre.padEnd(14)}${valor.padEnd(14)}${p === undefined ? `sin criterio (--${clave})` : `(${pide(p)})`}`;
  });
}

// secciones: [{ pregunta, graficos: [lineas], lectura }]
function armar({ comando, supuestos, titular, criterios, clave, secciones, avisos, detalle }) {
  const L = [BARRA, `ORACULO - ${comando}: LA GRAN FOTO`, BARRA, ''];
  titular.forEach((t) => L.push(...parrafo('  ', t)));
  L.push('', ...(criterios.length ? [...criterios, ''] : []), ...parrafo('  Antes de decidir: ', clave ? prueba(clave) + '.' : 'consigue el dato que menos conoces.'));
  L.push('', ...parrafo('  Tus supuestos: ', supuestos));
  if (!detalle) {
    secciones.forEach((s, i) => {
      L.push('', '-'.repeat(60), `${i + 1}. ${s.pregunta}`, '-'.repeat(60));
      s.graficos.forEach((g) => L.push(...g, ''));
      L.push(...parrafo('  En corto: ', s.lectura));
    });
    L.push('', ...avisos.flatMap((a) => parrafo('Nota: ', a)), ...parrafo('', 'Es una simulacion con tus supuestos: no predice ventas. La decision es tuya.'),
      ...parrafo('', 'Para ver todas las cifras, los demas graficos y las fuentes, agrega --detalle.'), BARRA);
  }
  return L.join('\n');
}

module.exports = { armar, filasCriterios, ICONO };
