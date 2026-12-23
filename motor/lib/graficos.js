// Graficos de texto (solo ASCII) para la opcion --grafico. No calculan supuestos nuevos: dibujan resultados
// de la simulacion y, para sensibilidad, mapa y semaforo, repiten la simulacion moviendo un supuesto.

const { money, f1 } = require('./formato');
const { num } = require('./args');
const { variar, DELTA, parsearDelta, etiquetaDelta } = require('./sensibilidad');
const { rejilla } = require('./probabilidad');
const umbralMod = require('./umbral');
const neg = require('./negocio');
const foto = require('./resumen');
const modelo = require('./modelo');

const ANCHO = 30;
const rep = (c, n) => c.repeat(Math.max(0, Math.round(n)));
const tope = (v) => Math.max(1e-9, ...v.map(Math.abs));
const titulo = (n, texto) => ['', `[${n}] ${texto}`];
const omitido = (n, texto, motivo) => ['', `[${n}] ${texto}: no se dibuja, ${motivo}`];

// filas: [etiqueta, valor, nota?]. Los negativos salen a la izquierda del eje.
function barras(filas, fmt = money) {
  const max = tope(filas.map((f) => f[1]));
  const neg = filas.some((f) => f[1] < 0);
  const ancho = Math.max(...filas.map((f) => f[0].length));
  return filas.map(([et, v, nota]) => {
    const n = v === 0 ? 0 : Math.max(1, Math.round((Math.abs(v) / max) * ANCHO));
    const barra = neg ? `${(v < 0 ? rep('-', n) : '').padStart(ANCHO)}|${(v > 0 ? rep('#', n) : '').padEnd(ANCHO)}` : rep('#', n).padEnd(ANCHO);
    return `${et.padEnd(ancho)}  ${barra}  ${fmt(v)}${nota ? '  ' + nota : ''}`;
  });
}

// Cascada: pasos = [etiqueta, monto] (el primero es el ingreso, los demas suman o restan); cierra con el total.
function cascada(pasos, total, etTotal) {
  let acumulado = 0;
  const tramos = pasos.map(([et, v]) => {
    const t = [et, Math.min(acumulado, acumulado + v), Math.max(acumulado, acumulado + v), v];
    acumulado += v;
    return t;
  });
  tramos.push([etTotal, Math.min(0, total), Math.max(0, total), total]);
  const min = Math.min(0, ...tramos.map((t) => t[1]));
  const max = Math.max(1e-9, ...tramos.map((t) => t[2]));
  const x = (v) => Math.round(((v - min) / (max - min)) * 40);
  const ancho = Math.max(...tramos.map((t) => t[0].length));
  return tramos.map(([et, a, b, v]) => `${et.padEnd(ancho)}  ${(rep(' ', x(a)) + rep('#', Math.max(1, x(b) - x(a)))).padEnd(42)}${money(v)}`);
}

function embudo(pasos) {
  const max = tope(pasos.map((p) => p[1]));
  const ancho = Math.max(...pasos.map((p) => p[0].length));
  return pasos.map(([et, v]) => `${et.padEnd(ancho)}  ${rep('#', Math.max(v > 0 ? 1 : 0, (v / max) * 40)).padEnd(40)}  ${Math.round(v)}`);
}

// Regla: clientes necesarios para no perder contra clientes esperados.
function regla(equilibrio, esperado, total) {
  const x = (v) => Math.round((Math.min(v, total) / total) * 50);
  const linea = Array.from({ length: 51 }, (_, i) => (i < Math.min(x(equilibrio), x(esperado)) ? '-' : i < Math.max(x(equilibrio), x(esperado)) ? '=' : '.'));
  linea[x(equilibrio)] = 'E';
  linea[x(esperado)] = x(equilibrio) === x(esperado) ? '*' : 'X';
  const falta = equilibrio - esperado;
  return [`0 |${linea.join('')}| ${Math.round(total)}`,
    `E = equilibrio: ${Math.ceil(equilibrio)} clientes    X = esperados: ${Math.round(esperado)}`,
    falta > 0 ? `Faltan ${Math.ceil(falta)} clientes para no perder.` : `Hay un colchon de ${Math.floor(-falta)} clientes (${f1((-falta / esperado) * 100)}% de los esperados).`];
}

function histograma(valores) {
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const k = max > min ? 8 : 1;
  const paso = (max - min) / k || 1;
  const cubos = Array(k).fill(0);
  valores.forEach((v) => cubos[Math.min(k - 1, Math.floor((v - min) / paso))]++);
  const tallest = Math.max(...cubos);
  const et = cubos.map((_, i) => `${money(min + i * paso)} a ${money(i === k - 1 ? max : min + (i + 1) * paso)}`);
  const ancho = Math.max(...et.map((e) => e.length));
  const pierden = valores.filter((v) => v < 0).length;
  return [...cubos.map((c, i) => `${et[i].padEnd(ancho)}  ${rep('#', (c / tallest) * ANCHO).padEnd(ANCHO)}  ${c}`),
    `${pierden} de ${valores.length} replicas pierden (${f1((pierden / valores.length) * 100)}%). Es la variacion del simulador, no la de tus supuestos.`];
}

// filas: [{ nombre, menos, mas }] utilidad al mover el supuesto hacia abajo y hacia arriba.
function tornado(filas, base, delta) {
  const orden = [...filas].sort((a, b) => Math.abs(b.mas - b.menos) - Math.abs(a.mas - a.menos));
  const max = tope(orden.flatMap((f) => [f.menos - base, f.mas - base]));
  const rotulo = (f) => f.etiqueta || f.nombre;
  const ancho = Math.max(...orden.map((f) => rotulo(f).length));
  const d = etiquetaDelta(delta);
  const celda = (v) => (v - base) / max * 16;
  return [`Base: ${money(base)}. A la izquierda lo que empeora; a la derecha lo que mejora.`, ...orden.map((f) => {
    const [peor, mejor] = f.menos <= f.mas ? [['-', f.menos], ['+', f.mas]] : [['+', f.mas], ['-', f.menos]];
    const izq = rep('#', -celda(peor[1])).padStart(16);
    const der = rep('#', celda(mejor[1])).padEnd(16);
    return `${rotulo(f).padEnd(ancho)}  ${(peor[0] + d + '% ' + money(peor[1])).padStart(19)} ${izq}|${der} ${mejor[0]}${d}% ${money(mejor[1])}`;
  })];
}

// Regla del semaforo (se imprime con el grafico).
function semaforo(filas, base, cumple, delta, condicion) {
  const d = etiquetaDelta(delta);
  return [`Regla: ROJO si moverlo ${d}% cambia el veredicto (${condicion}); AMARILLO si la utilidad se mueve 25% o mas; VERDE si no.`,
    ...filas.map((f) => {
      const cambia = cumple(f.menos) !== cumple(base) || cumple(f.mas) !== cumple(base);
      const giro = Math.max(Math.abs(f.menos - base), Math.abs(f.mas - base)) / Math.max(1e-9, Math.abs(base));
      // Icono y palabra: la palabra queda para quien no distinga los colores o no tenga fuente de emojis
      const color = cambia ? '\u{1F534} ROJO    ' : giro >= 0.25 ? '\u{1F7E1} AMARILLO' : '\u{1F7E2} VERDE   ';
      return { orden: cambia ? 0 : giro >= 0.25 ? 1 : 2, giro, texto: `${color}  ${f.etiqueta || f.nombre}: ${giro > 1 ? `la utilidad cambia hasta ${money(Math.max(Math.abs(f.menos - base), Math.abs(f.mas - base)))}, mas que la propia utilidad base` : `la utilidad cambia hasta ${f1(giro * 100)}%`}` };
    }).sort((a, b) => a.orden - b.orden || b.giro - a.giro).map((f) => f.texto),
    'Comprueba primero lo de arriba.'];
}

// Clientes que quedan y caja acumulada, mes a mes. margenes: [{ n, margen }] por grupo de clientes.
function porMes({ margenes, churn, meses, cac, fijoInicial, fijoMensual }) {
  const n = margenes.reduce((a, g) => a + g.n, 0);
  const margen = margenes.reduce((a, g) => a + g.n * g.margen, 0);
  const filas = [];
  let caja = -fijoInicial - cac * n;
  for (let t = 1; t <= meses; t++) {
    const queda = (1 - churn) ** (t - 1);
    caja += margen * queda - fijoMensual;
    filas.push({ mes: t, clientes: n * queda, caja });
  }
  return filas;
}

const muestra = (filas, max = 12) => {
  if (filas.length <= max) return filas;
  const paso = Math.ceil(filas.length / max);
  return filas.filter((f, i) => i % paso === 0 || i === filas.length - 1);
};

function graficosMes(filas) {
  const vistas = muestra(filas);
  const recupera = filas.find((f) => f.caja >= 0);
  return [
    ...titulo(9, 'Clientes que quedan mes a mes (los que entraron el primer mes)'),
    ...barras(vistas.map((f) => [`mes ${String(f.mes).padStart(2)}`, f.clientes]), (v) => String(Math.round(v))),
    ...titulo(10, 'Caja acumulada'),
    ...barras(vistas.map((f) => [`mes ${String(f.mes).padStart(2)}`, f.caja])),
    recupera ? `La caja deja de ser negativa en el mes ${recupera.mes}${filas.slice(recupera.mes).some((f) => f.caja < 0) ? ' y vuelve a caer despues' : ''}.` : 'La caja no llega a ser positiva en el plazo.'
  ];
}

// Igual que graficosMes, con la lectura de negocio de cada uno.
function mesConLectura(filas, churn) {
  const base = graficosMes(filas);
  const corte = base.indexOf('[10] Caja acumulada') - 1;
  const n = filas[0].clientes;
  const fin = filas[filas.length - 1];
  const peor = Math.min(0, ...filas.map((f) => f.caja));
  const recupera = filas.find((f) => f.caja >= 0);
  return [...base.slice(0, corte), ...neg.lectura(
    `empiezas con ${Math.round(n)} clientes y en el mes ${fin.mes} quedan ${Math.round(fin.clientes)}.`,
    `para no encogerte tienes que conseguir unos ${Math.ceil(n * churn)} clientes nuevos al mes; este calculo no los incluye.`,
    'pregunta a quienes se fueron (o se irian) por que, antes de gastar en conseguir mas.'),
  ...base.slice(corte), ...neg.lectura(
    recupera ? `la caja deja de ser negativa en el mes ${recupera.mes} y termina en ${neg.soles(fin.caja)}.` : `la caja termina en ${neg.soles(fin.caja)}: no se recupera en el plazo.`,
    peor < 0 ? `necesitas respaldar al menos ${neg.soles(-peor)}. Se supone que todos los clientes entran el primer mes; si llegan de a pocos, hara falta mas.` : 'con estos supuestos no necesitas dinero de respaldo, algo poco comun: revisa que no falte un gasto.',
    'de donde saldria ese dinero y que pasa si las ventas tardan tres meses mas.')];
}

const mesRecupera = (filas) => { const r = filas.find((f) => f.caja >= 0); return r ? r.mes : null; };

const curvaPuntos = (puntos, mejor, max = 16) => {
  const paso = Math.ceil(puntos.length / max) || 1;
  return puntos.filter((p, i) => i % paso === 0 || i === puntos.length - 1 || p.x === mejor);
};

// Graficos de precio y tasa.
function precioTasa({ tipo, opts, result, simular, defectos }) {
  const criteriosDados = neg.leerCriterios(opts);
  const esPrecio = tipo === 'precio';
  const conMercado = esPrecio && opts['market-size'] !== undefined;
  const fijo = opts['fixed-cost'] === undefined ? 0 : num(opts, 'fixed-cost');
  const def = opts.umbral !== undefined ? umbralMod.parsear(opts.umbral) : undefined;
  const delta = opts.delta !== undefined ? parsearDelta(opts.delta) : DELTA;
  const optimo = esPrecio ? result.best.profit : result.optimalByProfit;
  const etX = (x) => (esPrecio ? money(x) : `${f1(x)}%`);
  const xOpt = esPrecio ? optimo.price : optimo.rate * 100;
  const utilidad = (o) => (esPrecio ? (conMercado ? o.expectedNetProfit : o.expectedProfit) : o.profitPerApplicant);
  const unidad = esPrecio ? (conMercado ? 'utilidad neta del mes' : 'utilidad por cliente potencial') : 'utilidad por postulante';
  const L = ['', `--- Graficos (${unidad}) ---`];
  const vista = {}; // graficos que reutiliza la gran foto

  const puntos = (esPrecio ? result.points : result.rows).map((p) => ({ x: esPrecio ? p.price : p.rate * 100, u: utilidad(p) }));
  L.push(...titulo(1, esPrecio ? 'Curva de precios' : 'Curva de tasas'),
    ...(vista.curva = barras(curvaPuntos(puntos, xOpt).map((p) => [etX(p.x), p.u, p.x === xOpt ? '<- mayor' : '']))));
  const mejorU = utilidad(optimo);
  const tramo = puntos.filter((p) => mejorU > 0 && p.u >= mejorU * 0.95).map((p) => p.x);
  const unico = tramo.length === 1; // un solo punto llega al 95%: no hay tramo que anunciar
  const queX = esPrecio ? 'precio' : 'tasa';
  L.push(...neg.lectura(
    mejorU > 0 ? (unico ? `lo que mas deja es ${etX(xOpt)}; ningun otro ${queX} probado llega al 95% de eso.` : `lo que mas deja es ${etX(xOpt)}; entre ${etX(Math.min(...tramo))} y ${etX(Math.max(...tramo))} se gana casi lo mismo (95% o mas).`) : `ningun punto probado deja ganancia; el menos malo es ${etX(xOpt)}.`,
    mejorU > 0 ? (unico ? `alejarte de ese ${queX} cuesta: revisa en la curva cuanto pierdes antes de moverlo.` : `tienes un tramo, no un numero exacto: dentro de el elige por lo que la simulacion no ve (competencia, imagen, facilidad de cobro).`) : `mover el ${queX} no arregla el negocio: hay que cambiar costos, propuesta o publico.`,
    `que ${queX} cobra hoy quien resuelve lo mismo para tu cliente.`));

  if (!esPrecio) {
    L.push(...titulo(3, `Cascada por postulante, a ${etX(xOpt)}`), ...(vista.cascada = cascada([['Interes', optimo.interestPerApplicant], ['- Fondeo', -optimo.fundingPerApplicant],
      ['- No pagados', -optimo.lossPerApplicant], ['- Operativo', -optimo.opexPerApplicant]], optimo.profitPerApplicant, '= Utilidad')));
    const restas = [['el fondeo', optimo.fundingPerApplicant], ['los no pagados', optimo.lossPerApplicant], ['el gasto operativo', optimo.opexPerApplicant]].sort((a, b) => b[1] - a[1]);
    L.push(...neg.lectura(`de cada ${neg.soles(optimo.interestPerApplicant)} de interes te quedan ${neg.soles(optimo.profitPerApplicant)}; la resta mas grande: ${restas[0][0]} (${neg.soles(restas[0][1])}).`,
      'es la partida donde una misma mejora en porcentaje te deja mas dinero.', `que puedes hacer en concreto para bajar ${restas[0][0]}.`));
  }

  // Supuestos que se pueden mover uno por uno
  const claves = (esPrecio ? ['wtp', 'cost', 'fixed-cost', 'market-size'] : ['funding', 'lgd', 'pd', 'rmax'])
    .filter((k) => opts[k] !== undefined && ((conMercado && !def) || !['fixed-cost', 'market-size'].includes(k)));
  // Con --umbral se juzga como en el reporte: utilidad por cliente; sin el, la del grafico
  const juicio = (r) => {
    const o = esPrecio ? r.best.profit : r.optimalByProfit;
    return def ? (esPrecio ? o.expectedProfit : o.profitPerApplicant) : utilidad(o);
  };
  const cumple = def ? (u) => umbralMod.cumple(def, u) : (u) => u > 0;
  const condicion = def ? def.texto : 'utilidad mayor que 0';
  const mover = (o, k, factor) => (k === 'market-size' ? { ...o, [k]: String(Math.round(num(o, k) * factor)) } : variar(o, k, factor));
  const base = juicio(result);
  const ROTULOS = { wtp: 'lo que pagan', cost: 'costo unitario', 'fixed-cost': 'gasto fijo', 'market-size': 'clientes potenciales', rmax: 'tasa que aceptan', pd: 'no pago', lgd: 'perdida si no paga', funding: 'costo de fondos' };
  const filas = claves.map((k) => ({ nombre: k, etiqueta: ROTULOS[k], menos: juicio(simular(tipo, mover(opts, k, 1 - delta))), mas: juicio(simular(tipo, mover(opts, k, 1 + delta))) }));
  L.push(...titulo(4, `Que supuesto pesa mas${def ? ' (utilidad por cliente, como tu umbral)' : ''}`), ...(vista.tornado = filas.length ? tornado(filas, base, delta) : ['No hay supuestos que mover.']));
  const porPeso = [...filas].sort((a, b) => Math.abs(b.mas - b.menos) - Math.abs(a.mas - a.menos));
  const clave = porPeso.length ? porPeso[0].nombre : undefined;
  if (clave) L.push(...neg.lectura(`lo que mas mueve el resultado es ${neg.nombre(clave)}.`, 'equivocarte ahi cuesta mas que en cualquier otro dato: es donde conviene gastar en averiguar.', neg.prueba(clave) + '.'));
  let pctColchon;
  let mesCaja;
  let hayPlazo = false;

  if (esPrecio) {
    const margen = xOpt - num(opts, 'cost');
    if (conMercado && opts['fixed-cost'] !== undefined && margen > 0) {
      L.push(...titulo(5, `Regla de equilibrio, a ${etX(xOpt)}`), ...(vista.regla = regla(fijo / margen, optimo.expectedBuyers, num(opts, 'market-size'))));
      const eq = Math.ceil(fijo / margen);
      pctColchon = optimo.expectedBuyers ? ((optimo.expectedBuyers - fijo / margen) / optimo.expectedBuyers) * 100 : 0;
      L.push(...neg.lectura(`necesitas ${eq} clientes para no perder y esperas ${Math.round(optimo.expectedBuyers)}.`,
        pctColchon > 0 ? `puedes vender ${f1(pctColchon)}% menos de lo esperado antes de perder.` : 'con lo esperado no cubres el gasto fijo.',
        `en cuanto tiempo llegarias de verdad a ${eq} clientes.`));
    } else L.push(...omitido(5, 'Regla de equilibrio', 'faltan --market-size y --fixed-cost, o el precio no cubre el costo'));
    if (conMercado) {
      L.push(...titulo(6, `Embudo, a ${etX(xOpt)}`), ...embudo([['Potenciales', num(opts, 'market-size')], ['Compran', optimo.expectedBuyers]]),
        `Utilidad neta del mes: ${money(optimo.expectedNetProfit)}`);
      const total = num(opts, 'market-size');
      L.push(...neg.lectura(`compran ${Math.round(optimo.expectedBuyers)} de ${total}; ${Math.round(total - optimo.expectedBuyers)} no.`,
        'tu resultado depende de llegar a todos los potenciales: si solo se entera la mitad, las ventas caen en la misma proporcion.',
        'por que canal se enteraran y cuanto cuesta llegar a ellos.'));
    } else L.push(...omitido(6, 'Embudo', 'falta --market-size'));
  }

  // Antes y despues: contra tu valor actual si lo diste; si no, contra el que maximiza ingreso
  const actual = opts.actual !== undefined ? puntos.find((p) => Math.abs(p.x - num(opts, 'actual')) < 1e-6) : undefined;
  const otro = esPrecio ? result.best.revenue : result.optimalByVolume;
  const antes = actual || { x: esPrecio ? otro.price : otro.rate * 100, u: utilidad(otro) };
  L.push(...titulo(7, 'Antes y despues'), ...barras([
    [`${actual ? 'tu actual' : esPrecio ? 'maximo ingreso' : 'maximo volumen'} ${etX(antes.x)}`, antes.u],
    [`maxima utilidad ${etX(xOpt)}`, utilidad(optimo)]]), `Diferencia: ${money(utilidad(optimo) - antes.u)}`);
  // Clientes que se dejan de atender al pasar del escenario anterior al que mas deja
  const acepta = (x) => {
    const p = (esPrecio ? result.points : result.rows).find((q) => Math.abs((esPrecio ? q.price : q.rate * 100) - x) < 1e-6);
    return p && (esPrecio ? p.pmfScore : p.takeUp);
  };
  const a0 = acepta(antes.x);
  const a1 = acepta(xOpt);
  const pctPerdida = a0 ? Math.max(0, ((a0 - a1) / a0) * 100) : undefined;
  const gana = utilidad(optimo) - antes.u;
  L.push(...neg.lectura(`pasar de ${etX(antes.x)} a ${etX(xOpt)} deja ${neg.soles(gana)} mas${pctPerdida === undefined ? '' : ` y ${pctPerdida > 0 ? `pierde ${f1(pctPerdida)}% de los clientes` : 'no pierde clientes'}`}.`,
    pctPerdida > 0 ? 'ganas mas atendiendo a menos gente: pesa lo que valen para ti esos clientes (recomendaciones, ventas futuras).' : 'no hay clientes que sacrificar en este cambio.',
    actual ? 'prueba el cambio primero con una parte de tus clientes.' : 'si ya vendes, repite con --actual para comparar contra lo que cobras hoy.'));

  if (esPrecio && opts.churn !== undefined && conMercado) {
    const meses = porMes({ margenes: [{ n: optimo.expectedBuyers, margen: xOpt - num(opts, 'cost') }], churn: num(opts, 'churn'),
      meses: opts.horizon === undefined ? 12 : num(opts, 'horizon'), cac: opts.cac === undefined ? 0 : num(opts, 'cac'), fijoInicial: fijo, fijoMensual: 0 });
    hayPlazo = true;
    vista.caja = barras(muestra(meses, 6).map((m) => [`mes ${String(m.mes).padStart(2)}`, m.caja]));
    vista.respaldo = -Math.min(0, ...meses.map((m) => m.caja));
    vista.final = meses[meses.length - 1];
    mesCaja = mesRecupera(meses);
    L.push(...mesConLectura(meses, num(opts, 'churn')), 'El costo fijo se resta una sola vez, al inicio, como en el reporte.');
  } else if (esPrecio) {
    L.push(...omitido(9, 'Clientes mes a mes', 'faltan --churn y --market-size'), ...omitido(10, 'Caja acumulada', 'faltan --churn y --market-size'));
  }

  const g = rejilla(tipo, result);
  const enOptimo = g && g.find((p) => Math.abs(p.x - xOpt) < 1e-6);
  if (enOptimo) {
    const v = conMercado ? enOptimo.valores.map((u) => u * num(opts, 'market-size') - fijo) : enOptimo.valores;
    L.push(...titulo(11, `Histograma de replicas, a ${etX(xOpt)}`), ...histograma(v));
    const malas = v.filter((u) => u < 0).length;
    L.push(...neg.lectura(`con los mismos supuestos, el peor caso simulado da ${neg.soles(Math.min(...v))} y el mejor ${neg.soles(Math.max(...v))}.`,
      malas ? `en ${f1((malas / v.length) * 100)}% de los casos pierdes aun teniendo razon en tus supuestos: necesitas aguantar esos casos.` : 'el azar de quien llega no te lleva a perder; el riesgo esta en que los supuestos esten mal.',
      'si podrias pagar tus cuentas en el peor de estos casos.'));
  } else L.push(...omitido(11, 'Histograma de replicas', 'la simulacion no trajo resultados por replica'));

  const movibles = filas.filter((f) => !['fixed-cost', 'market-size'].includes(f.nombre)).sort((a, b) => Math.abs(b.mas - b.menos) - Math.abs(a.mas - a.menos));
  if (movibles.length >= 2) {
    const [a, b] = movibles.map((f) => f.nombre);
    const pasos = [-2, -1, 0, 1, 2];
    const d = etiquetaDelta(delta);
    const et = (m) => (m === 0 ? 'base' : `${m > 0 ? '+' : ''}${etiquetaDelta(m * delta)}%`);
    L.push(...titulo(12, `Mapa: ${a} (filas) contra ${b} (columnas), pasos de ${d}%`), `${''.padEnd(8)}${pasos.map((m) => et(m).padStart(7)).join('')}`,
      ...pasos.map((i) => et(i).padEnd(8) + pasos.map((j) => {
        const u = juicio(simular(tipo, variar(variar(opts, a, 1 + i * delta), b, 1 + j * delta)));
        return (!cumple(u) ? '###' : u < (def ? def.min : 0) + Math.abs(base) * 0.25 ? '+++' : '...').padStart(7);
      }).join('')),
      `### no cumple (${condicion})   +++ cumple por poco (margen menor al 25% de la base)   ... cumple`);
    const malas = pasos.flatMap((i) => pasos.map((j) => ({ i, j }))).filter(({ i, j }) => !cumple(juicio(simular(tipo, variar(variar(opts, a, 1 + i * delta), b, 1 + j * delta)))));
    const cerca = [...malas].sort((p, q) => Math.abs(p.i) + Math.abs(p.j) - Math.abs(q.i) - Math.abs(q.j))[0];
    L.push(...neg.lectura(malas.length ? `${malas.length} de 25 combinaciones no cumplen; la mas cercana: ${neg.nombre(a)} ${et(cerca.i)} y ${neg.nombre(b)} ${et(cerca.j)}.` : `ninguna de las 25 combinaciones falla.`,
      malas.length ? 'esa es la situacion que hay que vigilar: dos cosas que salen mal a la vez.' : `aguanta errores de hasta ${etiquetaDelta(2 * delta)}% en esos dos datos; un error mayor no esta probado.`,
      malas.length ? 'que senal te avisaria a tiempo y que harias si aparece.' : 'si tus datos podrian estar equivocados en mas que eso.'));
  } else L.push(...omitido(12, 'Mapa de calor', 'hacen falta dos supuestos que mover (con --wtp-file la disposicion a pagar no se mueve)'));

  L.push(...titulo(14, 'Semaforo de supuestos'), ...(vista.semaforo = filas.length ? semaforo(filas, base, cumple, delta, condicion) : ['No hay supuestos que mover.']));

  const criterios = esPrecio ? [neg.colchon(criteriosDados, pctColchon), neg.recuperacion(criteriosDados, mesCaja, hayPlazo),
    neg.perdida(criteriosDados, pctPerdida, `de ${etX(antes.x)} a ${etX(xOpt)}`)] : ['los criterios de colchon, recuperacion y perdida de clientes son para precio y planes'];
  L.push(...neg.paraDecidir({
    decision: esPrecio ? `que precio cobrar (la simulacion apunta a ${etX(xOpt)}).` : `que tasa ofrecer (la simulacion apunta a ${etX(xOpt)}).`,
    riesgo: utilidad(optimo) <= 0 ? 'con estos supuestos ningun punto deja ganancia.' : clave ? `que ${neg.nombre(clave)} no sea como supones.` : 'no hay supuestos que mover.',
    clave, criterios, pregunta: 'que resultado de la primera prueba te haria desistir?'
  }));
  if (!esPrecio) return { texto: L.join('\n'), resumen: resumenTasa({ opts, defectos, vista, xOpt, optimo, utilidad, clave, antes, tramo, pctPerdida }) };
  return { texto: L.join('\n'), resumen: resumenPrecio({ opts, result, vista, xOpt, optimo, utilidad, conMercado, clave, criteriosDados, pctColchon, mesCaja, hayPlazo, pctPerdida, antes, tramo }) };
}

function resumenPrecio({ opts, result, vista, xOpt, optimo, utilidad, conMercado, clave, criteriosDados, pctColchon, mesCaja, hayPlazo, pctPerdida, antes, tramo }) {
  const u = utilidad(optimo);
  const titular = [];
  if (u <= 0) titular.push(`Ningun precio probado deja ganancia. El menos malo es ${money(xOpt)}, con ${money(u)}${conMercado ? ' al mes' : ' por cliente potencial'}.`);
  else titular.push(`Lo que mas deja es cobrar ${money(xOpt)}: ${money(u)}${conMercado ? ' al mes' : ' por cliente potencial'}${hayPlazo ? ` y ${money(vista.final.caja)} en ${vista.final.mes} meses` : ''}.`);
  if (vista.respaldo > 0) titular.push(`Necesitas respaldar al menos ${money(vista.respaldo)} para empezar.`);

  const horizonte = result.best.lifetime;
  const otro = hayPlazo && horizonte && horizonte.price !== xOpt ? ` Si miras el plazo completo, deja un poco mas ${money(horizonte.price)}.` : '';
  const cubre = u > 0 ? (tramo.length === 1 ? `Ningun otro precio probado llega al 95% de lo que deja ${money(xOpt)}: moverlo cuesta.` : `Entre ${money(Math.min(...tramo))} y ${money(Math.max(...tramo))} se gana casi lo mismo: tienes un tramo, no un numero exacto.`) : 'Mover el precio no arregla el negocio: revisa costos, propuesta o publico.';
  const alcanza = [];
  if (vista.regla) alcanza.push(vista.regla);
  if (vista.caja) alcanza.push(['Caja acumulada:', ...vista.caja]);
  const lecturaAlcanza = !vista.regla ? 'para saberlo, agrega --market-size y --fixed-cost, y que el precio cubra el costo.'
    : `puedes vender ${f1(pctColchon)}% menos de lo esperado antes de perder${!hayPlazo ? '. Agrega --churn para ver la caja mes a mes' : mesCaja === null ? ', pero la caja no se recupera en el plazo' : ` y la caja se recupera en el mes ${mesCaja}`}.`;
  return {
    comando: 'precio', titular, clave,
    supuestos: `precios de ${opts.min} a ${opts.max}; ${opts.wtp !== undefined ? `pagan entre ${opts.wtp.replace(',', ' y ')}` : `respuestas de ${opts['wtp-file']}`}; costo ${opts.cost}${[['fixed-cost', 'gasto fijo'], ['market-size', 'clientes potenciales'], ['cac', 'conseguir cliente']].filter(([k]) => opts[k] !== undefined).map(([k, t]) => `; ${t} ${opts[k]}`).join('')}${opts.churn === undefined ? '' : `; se van ${f1(num(opts, 'churn') * 100)}% al mes`}.`,
    criterios: foto.filasCriterios(criteriosDados, { colchon: pctColchon, mesCaja, hayPlazo, perdida: pctPerdida }),
    notaClientes: `Clientes: se compara ${money(antes.x)} con ${money(xOpt)}.`,
    secciones: [
      { pregunta: 'CUANTO COBRO?', graficos: [vista.curva], lectura: cubre + otro },
      { pregunta: 'ME ALCANZA?', graficos: alcanza, lectura: lecturaAlcanza },
      { pregunta: 'QUE PUEDE SALIR MAL?', graficos: [vista.tornado, vista.semaforo.slice(1, -1)], lectura: clave ? `lo que mas te puede mover el resultado es ${neg.nombre(clave)}: averigualo antes de gastar.` : 'no hay supuestos que mover.' }
    ]
  };
}

function resumenTasa({ opts, defectos, vista, xOpt, optimo, utilidad, clave, antes, tramo, pctPerdida }) {
  const u = utilidad(optimo);
  const tasa = `${f1(xOpt)}%`;
  const titular = u <= 0 ? [`Ninguna tasa probada deja ganancia. La menos mala es ${tasa}, con ${money(u)} por postulante.`]
    : [`Lo que mas deja es ofrecer ${tasa} anual: ${money(u)} por postulante.`,
      `A esa tasa aceptan ${f1(optimo.takeUp * 100)}% de los postulantes y la probabilidad de no pago es ${f1(optimo.avgPd * 100)}%.`];
  // Los parametros del prestamo que no diste los pone el simulador: se dicen siempre
  const prestamo = modelo.parametros(opts, defectos).filas.slice(0, 3)
    .map((p) => `${p.etiqueta.toLowerCase()} ${p.valor}${p.origen === 'tuyo' ? '' : ' (lo puso el simulador)'}`).join('; ');
  const cambio = pctPerdida > 0 ? ` Pasar de ${f1(antes.x)}% a ${tasa} deja mas, pero pierde ${f1(pctPerdida)}% de quienes aceptaban.` : '';
  return {
    comando: 'tasa', titular, clave, criterios: [],
    supuestos: `tasas de ${opts.min}% a ${opts.max}%; fondos ${opts.funding}%; se pierde ${f1(num(opts, 'lgd') * 100)}% si no pagan; no pago base ${opts.pd}%; aceptan entre ${opts.rmax.replace(',', '% y ')}%; ${prestamo}.`,
    secciones: [
      { pregunta: 'QUE TASA OFREZCO?', graficos: [vista.curva],
        lectura: (u > 0 ? (tramo.length === 1 ? `ninguna otra tasa probada llega al 95% de lo que deja ${f1(xOpt)}%: moverla cuesta.` : `entre ${f1(Math.min(...tramo))}% y ${f1(Math.max(...tramo))}% se gana casi lo mismo: tienes un tramo, no un numero exacto.`) : 'mover la tasa no arregla el producto: revisa costos, monto o publico.') + cambio },
      { pregunta: 'ME ALCANZA?', graficos: [vista.cascada],
        lectura: `de ${money(optimo.interestPerApplicant)} de interes quedan ${money(u)} despues de fondeo, no pagados y operacion. Es por postulante: faltan tus gastos fijos, que este comando no pide.` },
      { pregunta: 'QUE PUEDE SALIR MAL?', graficos: [vista.tornado, vista.semaforo.slice(1, -1)],
        lectura: clave ? `lo que mas te puede mover el resultado es ${neg.nombre(clave)}: averigualo antes de prestar.` : 'no hay supuestos que mover.' }
    ]
  };
}

// Intervalo |---o---| sobre una escala comun.
function intervalo(bajo, medio, alto, min, max) {
  const x = (v) => Math.round(((v - min) / (max - min || 1)) * 40);
  const linea = Array(41).fill(' ');
  for (let i = x(bajo); i <= x(alto); i++) linea[i] = '-';
  linea[x(bajo)] = '|';
  linea[x(alto)] = '|';
  linea[x(medio)] = 'o';
  return linea.join('');
}

function aprender(result) {
  const L = ['', '--- Graficos ---'];
  const wr = result.posterior.wtpRange;
  if (wr) {
    const min = Math.min(wr.assumed[0], wr.low[0]);
    const max = Math.max(wr.assumed[1], wr.high[1]);
    L.push(...titulo(13, 'Rango de duda de lo que pagan (95%); o = valor central'),
      `supuesto      ${intervalo(wr.assumed[0], (wr.assumed[0] + wr.assumed[1]) / 2, wr.assumed[1], min, max)}  ${money(wr.assumed[0])} a ${money(wr.assumed[1])}`,
      `nuevo minimo  ${intervalo(wr.low[0], wr.median[0], wr.high[0], min, max)}  ${money(wr.median[0])} (${money(wr.low[0])} a ${money(wr.high[0])})`,
      `nuevo maximo  ${intervalo(wr.low[1], wr.median[1], wr.high[1], min, max)}  ${money(wr.median[1])} (${money(wr.low[1])} a ${money(wr.high[1])})`);
  }
  if (result.predictions) {
    L.push('', 'Cuantos compran a cada precio (0% a 100%):',
      ...result.predictions.map((p) => `${money(p.price).padStart(10)}  ${intervalo(p.pmfScore.low, p.pmfScore.mean, p.pmfScore.high, 0, 100)}  ${f1(p.pmfScore.mean)}%`));
  }
  const personas = result.observations.reduce((a, o) => a + o.total, 0);
  L.push(...neg.lectura(`aprendiste de ${personas} personas o cotizaciones en ${result.observations.length} precio(s).`,
    result.observations.length === 1 ? 'con un solo precio, lo que se dice de los demas depende de tu supuesto inicial: el intervalo se ve mas firme de lo que es.' : 'los precios cercanos a los que probaste son los mas confiables.',
    'prueba un precio distinto a los ya observados antes de cambiar tu lista de precios.'));
  return L.join('\n');
}

module.exports = { precioTasa, aprender, barras, tornado, semaforo, embudo, regla, histograma, porMes, graficosMes, mesConLectura, mesRecupera, titulo, omitido };
