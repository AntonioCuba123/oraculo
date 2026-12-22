// Comando planes: cada cliente simulado toma el plan donde mas le sobra (valor menos precio), o ninguno.
//
// Los supuestos los da quien ejecuta; no hay valores de negocio por defecto. No usa prezzio.
// Supuesto del modelo: quien valora mucho un plan tambien valora mucho los otros (una sola posicion por
// cliente dentro de cada rango). El reporte muestra ademas que pasa si cada plan se valora por separado.

const fs = require('fs');
const path = require('path');
const { num, requerir } = require('./args');

const OPCIONES = ['planes', 'market-size', 'fixed-cost', 'churn', 'horizon', 'cac', 'runs', 'seed'];
const COLUMNAS = ['plan', 'precio', 'costo', 'valor_min', 'valor_max'];

function leerPlanes(ruta) {
  const abs = path.resolve(ruta);
  if (!fs.existsSync(abs)) throw new Error(`No existe el archivo de --planes: ${ruta}`);
  const lineas = fs.readFileSync(abs, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim() !== '');
  const primera = lineas.shift() || '';
  if (primera.includes(';')) throw new Error(`${ruta}: las columnas van separadas por comas, no por punto y coma (Excel en espanol usa punto y coma)`);
  const cab = primera.split(',').map((c) => c.trim().toLowerCase());
  if (COLUMNAS.some((c) => !cab.includes(c))) throw new Error(`${ruta}: la primera linea debe tener las columnas ${COLUMNAS.join(', ')}`);
  const planes = lineas.map((linea, i) => {
    const celdas = linea.split(',').map((c) => c.trim());
    if (celdas.length !== cab.length) throw new Error(`${ruta}, linea ${i + 2}: hay ${celdas.length} datos y deben ser ${cab.length}. Los decimales van con punto (29.5), no con coma`);
    const p = { nombre: celdas[cab.indexOf('plan')] };
    COLUMNAS.slice(1).forEach((c) => {
      const texto = celdas[cab.indexOf(c)];
      p[c] = Number(texto);
      if (!texto || !Number.isFinite(p[c]) || p[c] < 0) throw new Error(`${ruta}, linea ${i + 2}: ${c} debe ser un numero mayor o igual que 0`);
    });
    if (!p.nombre) throw new Error(`${ruta}, linea ${i + 2}: falta el nombre del plan`);
    if (p.valor_min >= p.valor_max) throw new Error(`${ruta}, linea ${i + 2}: valor_min debe ser menor que valor_max`);
    return p;
  });
  if (planes.length < 2 || planes.length > 5) throw new Error(`${ruta}: pon entre 2 y 5 planes`);
  if (new Set(planes.map((p) => p.nombre)).size !== planes.length) throw new Error(`${ruta}: hay planes con el mismo nombre`);
  return planes;
}

// Generador con semilla (mulberry32): el mismo comando da lo mismo en cualquier computadora.
function azar(semilla) {
  let s = semilla | 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function elegir(planes, posicion) {
  let mejor = -1;
  let sobra = 0;
  planes.forEach((p, i) => {
    const s = p.valor_min + posicion(i) * (p.valor_max - p.valor_min) - p.precio;
    if (s > sobra) { sobra = s; mejor = i; }
  });
  return mejor;
}

// Cada replica sortea market-size clientes. Devuelve, por replica, cuantos toman cada plan.
function sortear(planes, { clientes, replicas, semilla, porSeparado = false }) {
  const rnd = azar(semilla);
  return Array.from({ length: replicas }, () => {
    const conteo = planes.map(() => 0);
    for (let c = 0; c < clientes; c++) {
      const u = porSeparado ? planes.map(() => rnd()) : rnd();
      const i = elegir(planes, porSeparado ? (k) => u[k] : () => u);
      if (i >= 0) conteo[i]++;
    }
    return conteo;
  });
}

const media = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const percentil = (v, q) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(q * v.length))];

function resumir(planes, replicas, negocio) {
  const { fijo, churn, meses, cac } = negocio;
  // Meses que se cobra, en promedio, a quien entra el primer mes
  const cobros = churn === undefined ? undefined : (1 - (1 - churn) ** meses) / churn;
  const porPlan = planes.map((p, i) => {
    const compran = media(replicas.map((r) => r[i]));
    return { nombre: p.nombre, compran, margenMes: compran * (p.precio - p.costo), margenPlazo: cobros === undefined ? undefined : compran * ((p.precio - p.costo) * cobros - cac) };
  });
  const mes = replicas.map((r) => r.reduce((a, n, i) => a + n * (planes[i].precio - planes[i].costo), 0) - fijo);
  const plazo = cobros === undefined ? undefined
    : replicas.map((r) => r.reduce((a, n, i) => a + n * ((planes[i].precio - planes[i].costo) * cobros - cac), 0) - fijo * meses);
  return {
    porPlan,
    clientes: porPlan.reduce((a, p) => a + p.compran, 0),
    mes: media(mes), mesBajo: percentil(mes, 0.1), mesAlto: percentil(mes, 0.9),
    plazo: plazo && media(plazo)
  };
}

const soles = (v) => `${v < 0 ? '-' : ''}S/ ${Math.abs(v).toFixed(2)}`;
const pct = (v) => `${(100 * v).toFixed(1)}%`;

function construir(opts) {
  requerir(opts, ['planes', 'market-size']);
  const planes = leerPlanes(opts.planes);
  const entero = (k, defecto, max) => {
    const n = opts[k] === undefined ? defecto : num(opts, k);
    if (!Number.isInteger(n) || n < 1 || n > max) throw new Error(`--${k} debe ser un entero entre 1 y ${max}`);
    return n;
  };
  const clientes = entero('market-size', undefined, 100000);
  const replicas = entero('runs', 100, 1000);
  const semilla = opts.seed === undefined ? 1 : num(opts, 'seed');
  const fijo = opts['fixed-cost'] === undefined ? 0 : num(opts, 'fixed-cost');
  if (fijo < 0) throw new Error('--fixed-cost no puede ser negativo');
  const churn = opts.churn === undefined ? undefined : num(opts, 'churn');
  if (churn !== undefined && !(churn > 0 && churn <= 1)) throw new Error('--churn debe ser mayor que 0 y como maximo 1 (0.08 = 8% al mes)');
  if (churn === undefined && (opts.horizon !== undefined || opts.cac !== undefined)) throw new Error('--horizon y --cac necesitan --churn');
  const negocio = { fijo, churn, meses: entero('horizon', 12, 600), cac: opts.cac === undefined ? 0 : num(opts, 'cac') };
  if (negocio.cac < 0) throw new Error('--cac no puede ser negativo');

  const simular = (ps, extra = {}) => resumir(ps, sortear(ps, { clientes, replicas, semilla, ...extra }), negocio);
  const base = simular(planes);
  const conPlazo = base.plazo !== undefined;
  const linea = '='.repeat(60);
  const out = [linea, 'ORACULO - planes', linea, '', '--- Supuestos (los dio quien ejecuta; no son datos de mercado) ---'];
  planes.forEach((p) => out.push(`- ${p.nombre}: precio ${soles(p.precio)} al mes, costo ${soles(p.costo)}, lo valoran entre ${soles(p.valor_min)} y ${soles(p.valor_max)}`));
  out.push(`- Clientes potenciales: ${clientes}`, `- Gasto fijo al mes: ${opts['fixed-cost'] === undefined ? 'no lo diste (se toma 0)' : soles(fijo)}`);
  if (conPlazo) out.push(`- Clientes que se van cada mes: ${pct(churn)}`, `- Plazo: ${negocio.meses} meses`, `- Costo de conseguir cada cliente: ${opts.cac === undefined ? 'no lo diste (se toma 0)' : soles(negocio.cac)}`);

  planes.filter((p) => p.precio < p.costo).forEach((p) => out.push(`AVISO: ${p.nombre} tiene un precio menor que su costo: cada cliente de ese plan te hace perder. Revisa que no esten invertidos.`));
  out.push('', '--- Quien toma cada plan ---');
  base.porPlan.forEach((p) => out.push(`- ${p.nombre}: ${p.compran.toFixed(1)} clientes (${pct(p.compran / clientes)}), margen al mes ${soles(p.margenMes)}`));
  out.push(`- Ninguno: ${(clientes - base.clientes).toFixed(1)} (${pct(1 - base.clientes / clientes)})`);
  out.push(`- Utilidad del primer mes, ya restado el gasto fijo: ${soles(base.mes)} (entre replicas, p10 ${soles(base.mesBajo)} y p90 ${soles(base.mesAlto)})`);
  if (conPlazo) out.push(`- Utilidad en ${negocio.meses} meses, con el gasto fijo de cada mes: ${soles(base.plazo)}`);

  out.push('', '--- Si quitas un plan ---');
  planes.forEach((quitado, q) => {
    const resto = planes.filter((_, i) => i !== q);
    const r = simular(resto);
    const van = r.porPlan.map((p) => `${p.nombre} ${p.compran.toFixed(0)}`).join(', ');
    out.push(`- Sin ${quitado.nombre}: ${van}; mes ${soles(r.mes)} (${r.mes >= base.mes ? '+' : ''}${soles(r.mes - base.mes)})${conPlazo ? `; ${negocio.meses} meses ${soles(r.plazo)}` : ''}; valorando por separado, mes ${soles(simular(resto, { porSeparado: true }).mes)}`);
  });

  out.push('', '--- Si tu valoracion esta mal (todos los rangos a la vez) ---');
  [-0.2, 0.2].forEach((d) => {
    const r = simular(planes.map((p) => ({ ...p, valor_min: p.valor_min * (1 + d), valor_max: p.valor_max * (1 + d) })));
    out.push(`- Lo valoran ${Math.abs(d * 100)}% ${d < 0 ? 'menos' : 'mas'}: ${r.porPlan.map((p) => `${p.nombre} ${p.compran.toFixed(0)}`).join(', ')}; mes ${soles(r.mes)}`);
  });

  const sep = simular(planes, { porSeparado: true });
  out.push('', '--- El supuesto mas fuerte del modelo ---',
    'Arriba se supone que quien valora mucho un plan tambien valora mucho los otros.',
    `Si cada cliente valorara cada plan por separado: ${sep.porPlan.map((p) => `${p.nombre} ${p.compran.toFixed(0)}`).join(', ')}; mes ${soles(sep.mes)}`,
    'La realidad suele estar en medio: comprueba con clientes reales antes de quitar o cambiar un plan.',
    '', 'Lectura: es una simulacion con tus supuestos; no predice ventas. Todos los clientes entran el primer mes,',
    'pagan mensual y no cambian de plan.', '', `Seed: ${semilla} | Replicas: ${replicas}`, linea);
  return out.join('\n');
}

module.exports = { OPCIONES, construir, leerPlanes, sortear, resumir };
