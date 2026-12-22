// Preset: supuestos de negocio guardados por el usuario en un archivo JSON.
//
// El codigo no trae ningun valor: el archivo lo escribe quien usa el laboratorio.
// Formato: { "precio": { "min": 3, "max": 8, "wtp": "3,8", "cost": 2.5 }, "tasa": { ... } }
// Lo escrito en la linea de comandos tiene prioridad sobre el archivo.

const fs = require('fs');

// Opciones que un preset puede traer: los supuestos del tipo, mas runs y seed.
const EXTRAS = ['runs', 'seed'];

function cargar(ruta, tipo, supuestos) {
  let datos;
  try {
    datos = JSON.parse(fs.readFileSync(ruta, 'utf8'));
  } catch (e) {
    if (e.code === 'ENOENT') throw new Error(`No existe el preset: ${ruta}`);
    throw new Error(`El preset ${ruta} no es un JSON valido: ${e.message}`);
  }
  if (datos === null || typeof datos !== 'object' || Array.isArray(datos)) {
    throw new Error(`El preset ${ruta} debe ser un objeto con una seccion por comando ("precio", "tasa")`);
  }
  const seccion = datos[tipo];
  if (seccion === undefined) throw new Error(`El preset ${ruta} no tiene la seccion "${tipo}"`);
  if (seccion === null || typeof seccion !== 'object' || Array.isArray(seccion)) {
    throw new Error(`La seccion "${tipo}" del preset ${ruta} debe ser un objeto`);
  }
  const permitidas = [...supuestos, ...EXTRAS];
  const valores = {};
  for (const [k, v] of Object.entries(seccion)) {
    if (!permitidas.includes(k)) {
      throw new Error(`Clave desconocida en el preset (${tipo}): ${k}. Claves validas: ${permitidas.join(', ')}`);
    }
    if (typeof v !== 'string' && typeof v !== 'number') {
      throw new Error(`El valor de "${k}" en el preset (${tipo}) debe ser un numero o un texto (recibido: ${JSON.stringify(v)})`);
    }
    valores[k] = String(v);
  }
  return valores;
}

// Devuelve las opciones finales y que claves vinieron del preset y cuales la linea de comandos sobrescribio.
function aplicar(opts, valores) {
  const final = { ...opts };
  const delPreset = [];
  const sobrescritas = [];
  for (const [k, v] of Object.entries(valores)) {
    if (opts[k] !== undefined) { sobrescritas.push(k); continue; }
    final[k] = v;
    delPreset.push(k);
  }
  return { opts: final, delPreset, sobrescritas };
}

module.exports = { cargar, aplicar };
