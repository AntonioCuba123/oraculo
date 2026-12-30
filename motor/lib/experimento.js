// experimento: recorre la tarjeta de experimento. Separa lo que se sabe de lo que se supone, ordena los
// supuestos segun la duda que declaro quien ejecuta, calcula la regla de la prueba y, si hay resultado,
// la aplica y actualiza la disposicion a pagar. No decide: aplica la regla que escribio la persona.

const fs = require('fs');
const probabilidad = require('./probabilidad');
const { money } = require('./formato');
const voz = require('./voz');

const OPCIONES = ['tarjeta', 'seed', 'runs', 'voz'];
const CLAVES = ['wtp', 'cost', 'fixed-cost', 'market-size'];
const NOMBRES = { wtp: 'Lo que pagarian (WTP)', cost: 'Costo unitario', 'fixed-cost': 'Gasto fijo', 'market-size': 'Clientes posibles' };
const ORIGENES = ['dato', 'supuesto', 'aprendido'];

function soloClaves(obj, validas, donde) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error(`${donde}: falta o no es un objeto`);
  const mala = Object.keys(obj).find((k) => !validas.includes(k));
  if (mala) throw new Error(`${donde}: clave desconocida "${mala}". Validas: ${validas.join(', ')}`);
}

function numero(v, donde, { minimo = 0, entero = false } = {}) {
  const n = typeof v === 'number' ? v : NaN;
  if (!Number.isFinite(n) || n < minimo || (entero && !Number.isInteger(n))) {
    throw new Error(`${donde} debe ser un numero${entero ? ' entero' : ''} de al menos ${minimo} (recibido: ${v})`);
  }
  return n;
}

function valorDe(clave, v, donde) {
  if (clave !== 'wtp') return numero(v, donde, { minimo: clave === 'market-size' ? 1 : 0 });
  const p = String(v).split(',').map(Number);
  if (p.length !== 2 || p.some((x) => !Number.isFinite(x)) || p[0] < 0 || p[0] >= p[1]) throw new Error(`${donde} debe ser "min,max" con min < max (recibido: ${v})`);
  return String(v);
}

// Lee y valida la tarjeta completa antes de simular.
function leer(ruta) {
  let t;
  try {
    t = JSON.parse(fs.readFileSync(ruta, 'utf8').replace(/^\uFEFF/, ''));
  } catch (e) {
    throw new Error(e.code === 'ENOENT' ? `No existe la tarjeta: ${ruta}` : `La tarjeta no es un JSON valido: ${e.message}`);
  }
  soloClaves(t, ['decision', 'fecha', 'simulacion', 'meta', 'supuestos', 'prueba'], 'tarjeta');
  if (!t.decision || !t.fecha) throw new Error('La tarjeta necesita "decision" y "fecha"');
  soloClaves(t.simulacion, ['min', 'max'], 'simulacion');
  numero(t.simulacion.min, 'simulacion.min');
  if (numero(t.simulacion.max, 'simulacion.max') <= t.simulacion.min) throw new Error('simulacion.max debe ser mayor que simulacion.min');
  numero(t.meta, 'meta (utilidad neta minima al mes; 0 = no perder)');
  soloClaves(t.supuestos, CLAVES, 'supuestos');
  CLAVES.forEach((c) => {
    const s = t.supuestos[c];
    const donde = `supuestos.${c}`;
    soloClaves(s, ['valor', 'desde', 'hasta', 'origen', 'fuente'], donde);
    valorDe(c, s.valor, `${donde}.valor`);
    if (!ORIGENES.includes(s.origen)) throw new Error(`${donde}.origen debe ser ${ORIGENES.join(', ')}`);
    if (s.origen !== 'supuesto' && !s.fuente) throw new Error(`${donde}: si es "${s.origen}" escribe en "fuente" de donde sale. Si no lo puedes decir, es un supuesto`);
    const conRango = s.desde !== undefined || s.hasta !== undefined;
    if (s.origen === 'supuesto' && !conRango) throw new Error(`${donde}: un supuesto necesita "desde" y "hasta" (entre que valores dudas)`);
    if (conRango) { valorDe(c, s.desde, `${donde}.desde`); valorDe(c, s.hasta, `${donde}.hasta`); }
  });
  const p = t.prueba;
  soloClaves(p, ['descripcion', 'precio', 'personas', 'minimo', 'compraron', 'otros_precios'], 'prueba');
  if (!p.descripcion) throw new Error('prueba.descripcion: di que haras y con quien');
  numero(p.precio, 'prueba.precio');
  numero(p.personas, 'prueba.personas', { minimo: 1, entero: true });
  if (p.minimo !== undefined) numero(p.minimo, 'prueba.minimo', { entero: true });
  if (p.compraron !== undefined && numero(p.compraron, 'prueba.compraron', { entero: true }) > p.personas) throw new Error('prueba.compraron no puede pasar de prueba.personas');
  if (p.otros_precios !== undefined) {
    if (!Array.isArray(p.otros_precios) || p.compraron === undefined) throw new Error('prueba.otros_precios es una lista y necesita prueba.compraron');
    p.otros_precios.forEach((o) => {
      soloClaves(o, ['precio', 'personas', 'compraron'], 'prueba.otros_precios');
      numero(o.precio, 'otros_precios.precio');
      numero(o.personas, 'otros_precios.personas', { minimo: 1, entero: true });
      if (numero(o.compraron, 'otros_precios.compraron', { entero: true }) > o.personas) throw new Error('otros_precios.compraron no puede pasar de personas');
    });
  }
  return t;
}

// Compradores minimos en la prueba para que, a ese precio, se cubra el gasto fijo mas la meta.
function minimoNecesario({ precio, personas, cost, fijo, meta, mercado }) {
  if (precio <= cost) throw new Error(`prueba.precio (${precio}) no supera el costo (${cost}): a ese precio nunca se cubre el gasto fijo`);
  return Math.ceil((personas * (fijo + meta)) / (mercado * (precio - cost)) - 1e-9);
}

function construir(opts, { simular, aprender }) {
  if (opts.tarjeta === undefined) throw new Error('Falta --tarjeta ARCHIVO.json (mira casos/experimento-granola.json)');
  const t = leer(opts.tarjeta);
  const { supuestos: s, prueba: p, meta } = t;
  const base = Object.fromEntries(CLAVES.map((c) => [c, s[c].valor]));
  const simOpts = (v) => ({ min: String(t.simulacion.min), max: String(t.simulacion.max), wtp: String(v.wtp), cost: String(v.cost), seed: opts.seed, runs: opts.runs });
  const simulaciones = new Map();
  const correr = (v) => {
    const clave = `${v.wtp}|${v.cost}`;
    if (!simulaciones.has(clave)) simulaciones.set(clave, simular('precio', simOpts(v), { perRun: true }));
    return simulaciones.get(clave);
  };
  const neta = (v) => correr(v).best.profit.expectedProfit * v['market-size'] - v['fixed-cost'];
  // Utilidad neta del mes y en que parte de las replicas llega a la meta
  const resumen = (v) => {
    const r = correr(v);
    const prob = probabilidad.calcular('precio', r, { umbral: { min: (v['fixed-cost'] + meta) / v['market-size'], estricto: false } });
    return { precio: r.best.profit.price, neta: neta(v), replicas: prob ? Math.round(prob.pUmbral * 100) : null };
  };
  const linea = (r) => `precio ${money(r.precio)}, utilidad neta ${money(r.neta)} al mes${r.replicas === null ? '' : `; llega a la meta en ${r.replicas}% de las replicas`}`;

  const bar = '='.repeat(60);
  const L = [bar, 'ORACULO - experimento', bar, '', `Decision: ${t.decision}`, `Tarjeta del ${t.fecha} | Meta: utilidad neta de al menos ${money(meta)} al mes`, ''];

  L.push('--- 1. Clasificar: que sabes y que supones ---');
  CLAVES.forEach((c) => {
    const x = s[c];
    const rango = x.desde !== undefined ? ` (dudas entre ${x.desde} y ${x.hasta})` : '';
    L.push(`- ${NOMBRES[c]}: ${x.valor}${rango} -> ${x.origen.toUpperCase()}${x.fuente ? `: ${x.fuente}` : ''}`);
  });
  L.push(`Con estos valores: ${linea(resumen(base))}.`, '');

  L.push('--- 2. Priorizar: que pesa mas dentro de tu duda ---');
  const filas = CLAVES.filter((c) => s[c].desde !== undefined).map((c) => {
    const a = neta({ ...base, [c]: s[c].desde });
    const b = neta({ ...base, [c]: s[c].hasta });
    return { c, a, b, efecto: Math.abs(b - a) };
  }).sort((x, y) => y.efecto - x.efecto);
  filas.forEach((f) => L.push(`- ${NOMBRES[f.c]} [${s[f.c].origen}]: utilidad neta de ${money(f.a)} a ${money(f.b)} (diferencia ${money(f.efecto)})`));
  const primero = filas.find((f) => s[f.c].origen === 'supuesto');
  if (primero) {
    L.push(`Probar primero: ${NOMBRES[primero.c]}. Es el supuesto que mas mueve el resultado con la duda que declaraste.`);
    if (primero.c !== 'wtp') L.push(`OJO: la prueba de esta tarjeta mide quien compra a un precio; no comprueba ${NOMBRES[primero.c].toLowerCase()}. Escribe otra prueba para ese supuesto.`);
  } else L.push('No declaraste ningun supuesto.');
  L.push('Lectura: el orden depende de los rangos que escribiste. Mueve uno a la vez.', '');

  const necesario = minimoNecesario({ precio: p.precio, personas: p.personas, cost: base.cost, fijo: base['fixed-cost'], meta, mercado: base['market-size'] });
  const minimo = p.minimo !== undefined ? p.minimo : necesario;
  L.push('--- 3. La prueba y su regla (escribela antes de probar) ---');
  L.push(`- Prueba: ${p.descripcion}`);
  L.push(`- Regla: sigo si compran al menos ${minimo} de ${p.personas} a ${money(p.precio)}.`);
  L.push(`- Para llegar a la meta a ese precio hacen falta ${necesario} de ${p.personas}${p.minimo === undefined ? ' (de ahi sale la regla)' : ''}.`);
  if (minimo < necesario) L.push('- OJO: tu regla pide menos de lo que hace falta para la meta.');
  if (necesario > p.personas) L.push('- OJO: ni comprando todos se llega a la meta. Cambia precio, costo o gasto fijo antes de probar.');
  if (p.personas < 50) L.push(`- OJO: con ${p.personas} personas el margen es muy ancho: solo descarta errores grandes.`);
  L.push('');

  const hablado = { minimo, personas: p.personas, precio: p.precio, compraron: p.compraron,
    supuestos: CLAVES.filter((c) => s[c].origen === 'supuesto').length, primero: primero && NOMBRES[primero.c].replace(' (WTP)', '') };
  if (p.compraron === undefined) {
    if (opts.voz) voz.preparar(voz.frasesExperimento(hablado));
    L.push('--- 4. Medir ---', '- Todavia no hay resultado. Haz la prueba y anota "compraron" en la tarjeta.', bar);
    return L.join('\n');
  }

  const q = p.compraron / p.personas;
  const margen = 1.96 * Math.sqrt((q * (1 - q)) / p.personas);
  const corte = minimo / p.personas;
  const pc = (v) => `${Math.round(Math.min(Math.max(v, 0), 1) * 100)}%`;
  L.push('--- 4. Medir ---');
  L.push(`- Compraron ${p.compraron} de ${p.personas} (${pc(q)}; margen aproximado al 95%: ${pc(q - margen)} a ${pc(q + margen)}).`);
  L.push(`- Segun tu regla: ${p.compraron >= minimo ? 'CUMPLE' : 'NO CUMPLE'}.`);
  if (corte >= q - margen && corte <= q + margen) L.push(`- La muestra no es concluyente: el corte (${pc(corte)}) cae dentro del margen. Si la decision es cara, repite con mas personas en una tarjeta nueva.`);
  L.push('');

  const observaciones = [{ price: p.precio, buyers: p.compraron, total: p.personas },
    ...(p.otros_precios || []).map((o) => ({ price: o.precio, buyers: o.compraron, total: o.personas }))].sort((a, b) => a.price - b.price);
  const aprendido = aprender(simOpts(base), observaciones);
  const rango = aprendido.posterior.wtpRange;
  L.push('--- 5. Actualizar ---');
  if (!rango) L.push('- El simulador no devolvio un rango aprendido.');
  else {
    const wtp = rango.median.join(',');
    L.push(`- Lo que pagarian pasa de ${base.wtp} a cerca de ${wtp} (mediana; no incluye su incertidumbre).`);
    L.push(`- Con lo aprendido: ${linea(resumen({ ...base, wtp }))}.`);
  }
  if (opts.voz) {
    voz.preparar(voz.frasesExperimento({ ...hablado, concluyente: !(corte >= q - margen && corte <= q + margen),
      replicas: rango ? resumen({ ...base, wtp: rango.median.join(',') }).replicas : null }));
  }
  L.push('- La prueba no actualiza el costo, el gasto fijo ni los clientes posibles.', '');
  L.push('Sigo, cambio o paro lo decides tu. Si cambias la regla despues de ver el resultado, ya no es una prueba.', bar);
  return L.join('\n');
}

module.exports = { OPCIONES, leer, minimoNecesario, construir };
