// Comando planes: cada cliente simulado toma el plan donde mas le sobra (valor menos precio), o ninguno.
//
// Los supuestos los da quien ejecuta; no hay valores de negocio por defecto. No usa prezzio.
// Supuesto del modelo: quien valora mucho un plan tambien valora mucho los otros (una sola posicion por
// cliente dentro de cada rango). El reporte muestra ademas que pasa si cada plan se valora por separado.

const fs = require('fs');
const path = require('path');
const { num, requerir } = require('./args');
const g = require('./graficos');
const n = require('./negocio');
const foto = require('./resumen');

const OPCIONES = ['planes', 'market-size', 'fixed-cost', 'churn', 'horizon', 'cac', 'runs', 'seed', 'grafico', 'detalle', ...n.CRITERIOS];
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
    plazo: plazo && media(plazo),
    porReplica: mes
  };
}

const soles = (v) => `${v < 0 ? '-' : ''}S/ ${Math.abs(v).toFixed(2)}`;
const pct = (v) => `${(100 * v).toFixed(1)}%`;

// A donde van los clientes de cada plan si se quita uno (mismos clientes simulados, misma semilla).
function flujo(planes, quitado, { clientes, replicas, semilla }) {
  const rnd = azar(semilla);
  const resto = planes.map((p, i) => (i === quitado ? { ...p, precio: Infinity } : p));
  const destinos = new Map();
  for (let c = 0; c < clientes * replicas; c++) {
    const u = rnd();
    if (elegir(planes, () => u) !== quitado) continue;
    const i = elegir(resto, () => u);
    destinos.set(i, (destinos.get(i) || 0) + 1 / replicas);
  }
  return [...destinos].sort((a, b) => b[1] - a[1]).map(([i, n]) => ({ nombre: i < 0 ? 'Ninguno' : planes[i].nombre, n }));
}

function graficos({ planes, base, negocio, sorteo, simular, criterios }) {
  const clientes = sorteo.clientes;
  const conPlazo = base.plazo !== undefined;
  const delta = 0.1;
  const soloClientes = (v) => String(Math.round(v));
  const reparto = [...base.porPlan.map((p) => [p.nombre, p.compran]), ['Ninguno', clientes - base.clientes]];
  const vista = {};
  const L = ['', '--- Graficos (utilidad del primer mes) ---',
    ...g.titulo(2, 'Reparto entre planes'), ...(vista.reparto = g.barras(reparto, (v) => `${Math.round(v)} (${pct(v / clientes)})`))];
  const sosten = base.porPlan.reduce((a, b) => (b.margenMes > a.margenMes ? b : a));
  const bruto = base.porPlan.reduce((a, p) => a + p.margenMes, 0);
  L.push(...n.lectura(bruto > 0 ? `el plan ${sosten.nombre} pone ${pct(sosten.margenMes / bruto)} de tu margen; ${pct(1 - base.clientes / clientes)} de los potenciales no compra ninguno.` : 'ningun plan deja margen.',
    bruto > 0 ? `lo que le pase a ${sosten.nombre} (un competidor, una falla) le pasa a tu negocio.` : 'hay que revisar precios y costos antes de mirar nada mas.',
    'que les falta a quienes no compran: precio, funcion o confianza.'));

  const sin = planes.map((q, i) => ({ nombre: q.nombre, i, r: simular(planes.filter((_, k) => k !== i)) }));
  const mejor = sin.reduce((a, b) => (b.r.mes > a.r.mes ? b : a));
  const margenBruto = base.porPlan.reduce((a, p) => a + p.margenMes, 0);
  const margenMedio = base.clientes ? margenBruto / base.clientes : 0;

  // Sensibilidad: se mueven los supuestos dados
  const con = (ps, neg) => resumir(ps, sortear(ps, sorteo), neg).mes;
  const filas = [
    ['lo que valoran', (f) => con(planes.map((p) => ({ ...p, valor_min: p.valor_min * f, valor_max: p.valor_max * f })), negocio)],
    ['costo de atender', (f) => con(planes.map((p) => ({ ...p, costo: p.costo * f })), negocio)],
    ['clientes potenciales', (f) => resumir(planes, sortear(planes, { ...sorteo, clientes: Math.round(clientes * f) }), negocio).mes],
    ...(negocio.fijo ? [['gasto fijo', (f) => con(planes, { ...negocio, fijo: negocio.fijo * f })]] : [])
  ].map(([nombre, fn]) => ({ nombre, menos: fn(1 - delta), mas: fn(1 + delta) }));
  L.push(...g.titulo(4, 'Que supuesto pesa mas'), ...(vista.tornado = g.tornado(filas, base.mes, delta)));
  const clave = [...filas].sort((a, b) => Math.abs(b.mas - b.menos) - Math.abs(a.mas - a.menos))[0].nombre;
  L.push(...n.lectura(`lo que mas mueve el resultado es ${n.nombre(clave)}.`, 'equivocarte ahi cuesta mas que en cualquier otro dato.', n.prueba(clave) + '.'));
  let pctColchon;

  if (negocio.fijo && margenMedio > 0) {
    const eq = Math.ceil(negocio.fijo / margenMedio);
    pctColchon = base.clientes ? ((base.clientes - negocio.fijo / margenMedio) / base.clientes) * 100 : 0;
    L.push(...g.titulo(5, 'Regla de equilibrio (con el margen medio por cliente)'), ...(vista.regla = g.regla(negocio.fijo / margenMedio, base.clientes, clientes)),
      ...n.lectura(`necesitas ${eq} clientes para no perder y esperas ${Math.round(base.clientes)}.`,
        pctColchon > 0 ? `puedes vender ${pctColchon.toFixed(1)}% menos de lo esperado antes de perder, si la mezcla de planes no cambia.` : 'con lo esperado no cubres el gasto fijo.',
        `en cuanto tiempo llegarias de verdad a ${eq} clientes.`));
  } else L.push(...g.omitido(5, 'Regla de equilibrio', 'falta --fixed-cost o ningun cliente deja margen'));
  L.push(...g.titulo(6, 'Embudo'), ...g.embudo([['Potenciales', clientes], ['Compran', base.clientes]]),
    `Margen del mes ${soles(margenBruto)} - gasto fijo ${soles(negocio.fijo)} = ${soles(base.mes)}`,
    ...n.lectura(`compran ${Math.round(base.clientes)} de ${clientes} potenciales.`, 'esto supone que todos se enteran de tu oferta: si llegas a la mitad, compra la mitad.', 'por que canal llegaras y cuanto cuesta.'));
  L.push(...g.titulo(7, 'Antes y despues (utilidad del primer mes)'), ...g.barras([['todos los planes', base.mes], [`sin ${mejor.nombre}`, mejor.r.mes]]),
    `Se compara con el plan cuya salida deja mas. Diferencia: ${soles(mejor.r.mes - base.mes)}`);
  const pctPerdida = base.clientes ? Math.max(0, ((base.clientes - mejor.r.clientes) / base.clientes) * 100) : undefined;
  const dif = mejor.r.mes - base.mes;
  L.push(...n.lectura(`quitar ${mejor.nombre} ${dif >= 0 ? `deja ${soles(dif)} mas` : `deja ${soles(-dif)} menos`} al mes y pierde ${(pctPerdida || 0).toFixed(1)}% de los clientes.`,
    dif <= 0 ? 'ningun plan sobra: quitar cualquiera te cuesta dinero.' : pctPerdida >= 0.05 ? 'mas dinero hoy a cambio de menos clientes, que podrian recomendarte o subir de plan despues.' : 'en la simulacion nadie se va, todos pasan a otro plan: es el resultado que mas depende de como valoran cada plan.',
    'pregunta a usuarios de ese plan que harian si desaparece, antes de quitarlo.'));

  L.push(...g.titulo(8, 'A donde van los clientes si quitas un plan'));
  const inicioFlujo = L.length;
  sin.forEach(({ nombre, i }) => {
    const destinos = flujo(planes, i, sorteo);
    if (!destinos.length) return L.push(`${nombre}: nadie lo toma`);
    L.push(`${nombre} (${soloClientes(base.porPlan[i].compran)})`);
    destinos.forEach((d) => L.push(`  +--> ${d.nombre.padEnd(12)} ${'#'.repeat(Math.max(1, Math.round((d.n / base.porPlan[i].compran) * 30)))} ${soloClientes(d.n)}`));
  });

  vista.flujo = L.slice(inicioFlujo);
  let mesCaja;
  if (conPlazo && base.clientes) {
    const filasMes = g.porMes({ margenes: base.porPlan.map((p, i) => ({ n: p.compran, margen: planes[i].precio - planes[i].costo })),
      churn: negocio.churn, meses: negocio.meses, cac: negocio.cac, fijoInicial: 0, fijoMensual: negocio.fijo });
    mesCaja = g.mesRecupera(filasMes);
    vista.caja = g.barras(filasMes.filter((m, i) => i % Math.ceil(filasMes.length / 6) === 0 || i === filasMes.length - 1).map((m) => [`mes ${String(m.mes).padStart(2)}`, m.caja]));
    vista.respaldo = -Math.min(0, ...filasMes.map((m) => m.caja));
    L.push(...g.mesConLectura(filasMes, negocio.churn));
  } else L.push(...g.omitido(9, 'Clientes mes a mes', 'falta --churn'), ...g.omitido(10, 'Caja acumulada', 'falta --churn'));

  L.push(...g.titulo(11, 'Histograma de replicas'), ...g.histograma(base.porReplica),
    ...n.lectura(`con los mismos supuestos, el peor mes simulado da ${soles(Math.min(...base.porReplica))} y el mejor ${soles(Math.max(...base.porReplica))}.`,
      Math.min(...base.porReplica) >= 0 ? 'el azar de quien llega no te lleva a perder; el riesgo esta en que los supuestos esten mal.' : 'puedes perder aun teniendo razon en tus supuestos: necesitas aguantar esos meses.',
      'si podrias pagar tus cuentas en el peor de estos casos.'));
  L.push(...g.titulo(14, 'Semaforo de supuestos'), ...(vista.semaforo = g.semaforo(filas, base.mes, (u) => u > 0, delta, 'utilidad mayor que 0')));
  L.push(...n.paraDecidir({
    decision: `que planes ofrecer (hoy ${planes.map((p) => p.nombre).join(', ')}).`,
    riesgo: base.mes <= 0 ? 'con estos supuestos el primer mes no deja ganancia.' : `que ${n.nombre(clave)} no sea como supones; ademas el modelo supone que quien valora un plan valora los otros.`,
    clave,
    criterios: [n.colchon(criterios, pctColchon), n.recuperacion(criterios, mesCaja === undefined ? null : mesCaja, mesCaja !== undefined), n.perdida(criterios, pctPerdida, `si quitas ${mejor.nombre}`)],
    pregunta: 'que resultado de la primera prueba te haria cambiar de planes?'
  }));

  const titular = [base.mes > 0 ? `Con tus tres precios ganas ${soles(base.mes)} el primer mes${conPlazo ? ` y ${soles(base.plazo)} en ${negocio.meses} meses` : ''}.` : `Con estos precios el primer mes deja ${soles(base.mes)}.`];
  if (planes.length !== 3) titular[0] = titular[0].replace('tus tres precios', `tus ${planes.length} precios`);
  titular.push(dif > 0 ? `Quitar ${mejor.nombre} dejaria ${soles(dif)} mas al mes, pero depende mucho de como valoran cada plan.` : 'Ningun plan sobra: quitar cualquiera deja menos.');
  if (vista.respaldo > 0) titular.push(`Necesitas respaldar al menos ${soles(vista.respaldo)} para empezar.`);
  const resumen = {
    comando: 'planes', titular, clave,
    supuestos: `${planes.map((p) => `${p.nombre} ${p.precio} (cuesta ${p.costo}, lo valoran ${p.valor_min} a ${p.valor_max})`).join('; ')}; ${clientes} clientes potenciales; gasto fijo ${negocio.fijo}${conPlazo ? `; se van ${pct(negocio.churn)} al mes; conseguir cliente ${negocio.cac}` : ''}.`,
    criterios: foto.filasCriterios(criterios, { colchon: pctColchon, mesCaja: mesCaja === undefined ? null : mesCaja, hayPlazo: mesCaja !== undefined, perdida: pctPerdida }),
    avisos: [`en clientes perdidos se mide lo que pasa si quitas ${mejor.nombre}.`, ...planes.filter((p) => p.precio < p.costo).map((p) => `${p.nombre} tiene un precio menor que su costo.`)],
    secciones: [
      { pregunta: 'QUE PLANES OFREZCO?', graficos: [vista.reparto, ['Si quitas un plan, sus clientes van a:', ...vista.flujo]],
        lectura: 'quitar un plan no lleva a todos sus clientes al siguiente. El modelo supone que quien valora un plan valora los otros: confirmalo antes de quitar nada.' },
      { pregunta: 'ME ALCANZA?', graficos: [...(vista.regla ? [vista.regla] : []), ...(vista.caja ? [['Caja acumulada:', ...vista.caja]] : [])],
        lectura: !vista.regla ? 'para saberlo, agrega --fixed-cost.' : `puedes vender ${pctColchon.toFixed(1)}% menos de lo esperado antes de perder${mesCaja === undefined ? '. Agrega --churn para ver la caja mes a mes' : mesCaja === null ? ', pero la caja no se recupera en el plazo' : ` y la caja se recupera en el mes ${mesCaja}`}.` },
      { pregunta: 'QUE PUEDE SALIR MAL?', graficos: [vista.tornado, vista.semaforo.slice(1, -1)],
        lectura: `lo que mas te puede mover el resultado es ${n.nombre(clave)}: averigualo antes de gastar.` }
    ]
  };
  return { texto: L.join('\n'), resumen };
}

function construir(opts) {
  requerir(opts, ['planes', 'market-size']);
  const criterios = n.leerCriterios(opts);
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
  if (opts.detalle && !opts.grafico) throw new Error('--detalle se usa junto con --grafico');
  if (!opts.grafico) return out.join('\n');
  const vistas = graficos({ planes, base, negocio, simular, criterios, sorteo: { clientes, replicas, semilla } });
  const cabeza = foto.armar({ ...vistas.resumen, detalle: opts.detalle });
  return opts.detalle ? [cabeza, '', ...out, vistas.texto].join('\n') : cabeza;
}

module.exports = { OPCIONES, construir, leerPlanes, sortear, resumir };
