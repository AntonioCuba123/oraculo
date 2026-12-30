// Lectura y validacion de argumentos de linea de comandos.
//
// Cada comando declara sus opciones; una opcion desconocida es un error (una errata no se ignora en silencio).

// Opciones sin valor (banderas).
const BANDERAS = new Set(['guardar-snapshot', 'todos', 'sensibilidad', 'escenarios', 'sobrescribir', 'competencia-nombre-exacto', 'acumular', 'grafico', 'detalle', 'voz']);

function parseArgs(argv, permitidas) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) throw new Error(`Argumento inesperado: ${a}`);
    const key = a.slice(2);
    if (!permitidas.includes(key)) {
      throw new Error(`Opcion desconocida: --${key}. Opciones de este comando: ${permitidas.map((k) => '--' + k).join(', ')}`);
    }
    if (BANDERAS.has(key)) { opts[key] = true; continue; }
    const val = argv[i + 1];
    if (val === undefined || val.startsWith('--')) throw new Error(`Falta el valor de --${key}`);
    opts[key] = val;
    i++;
  }
  return opts;
}

function num(opts, key) {
  const n = Number(opts[key]);
  if (!Number.isFinite(n)) throw new Error(`--${key} debe ser un numero (recibido: ${opts[key]})`);
  return n;
}

function pair(opts, key) {
  const parts = String(opts[key]).split(',').map(Number);
  if (parts.length !== 2 || parts.some((x) => !Number.isFinite(x)) || parts[0] >= parts[1]) {
    throw new Error(`--${key} debe ser "min,max" con min < max (recibido: ${opts[key]})`);
  }
  return parts;
}

// Los supuestos de negocio no tienen valor por defecto: los da quien ejecuta.
function requerir(opts, claves) {
  const faltan = claves.filter((k) => opts[k] === undefined);
  if (faltan.length) {
    throw new Error(
      `Faltan supuestos de negocio: ${faltan.map((k) => '--' + k).join(', ')}. ` +
      'No hay valores por defecto: deben venir de quien usa el laboratorio.'
    );
  }
}

function elegir(opts, key, validos, porDefecto) {
  const v = opts[key] === undefined ? porDefecto : opts[key];
  if (!validos.includes(v)) throw new Error(`--${key} debe ser ${validos.join(', ')} (recibido: ${v})`);
  return v;
}

module.exports = { parseArgs, num, pair, requerir, elegir };
