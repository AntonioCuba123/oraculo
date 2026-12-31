// Reporte de precio optimo / tasa optima: simulacion de prezzio + contexto real de finko y climarket.
//
// Los datos de mercado son contexto: no modifican la simulacion. Cada dato muestra su fecha y su modo
// de procedencia (vivo, local, snapshot).

const { money, f1 } = require('../formato');
const { num } = require('../args');
const { etiqueta } = require('../dato');
const { RUNS_POR_DEFECTO } = require('../fuentes/prezzio');
const { MIN_REPLICAS } = require('../probabilidad');
const { etiquetaDelta } = require('../sensibilidad');
const modeloMod = require('../modelo');
const equilibrio = require('../equilibrio');
const competenciaMod = require('../competencia');
const { translateLine } = require('../../prezzio/src/cli/i18n');

const STALE_DAYS = 7;
const POCAS_RESPUESTAS = 20; // mismo umbral con que prezzio avisa que la curva sale gruesa

// Indicadores de finko que usa este reporte.
const FINKO_IDS = ['pe_tasa_referencia_bcrp', 'pe_ipc_var_mensual', 'pe_ipc_var_12m', 'intl_com_cobre'];

function lecturaBsi(bsi) {
  if (bsi.sinBaseline) return 'sin historial de 30 dias: el 100 es por construccion y NO indica estabilidad';
  const v = bsi.valor;
  if (v > 105) return 'estres (canasta mas cara que hace 30 dias)';
  if (v < 95) return 'alivio (canasta mas barata que hace 30 dias)';
  return 'zona normal';
}

function variacion(d) {
  if (!d.variacion12m) return 'sin referencia a 12 meses';
  const v = d.variacion12m;
  return `${v.valor >= 0 ? '+' : ''}${f1(v.valor)}${v.unidad === '%' ? '%' : ' ' + v.unidad} vs hace 12 meses`;
}

function lineasFinko(items) {
  const t = items.pe_tasa_referencia_bcrp;
  const m = items.pe_ipc_var_mensual;
  const a = items.pe_ipc_var_12m;
  const c = items.intl_com_cobre;
  return [
    `- Tasa de referencia BCRP: ${t.valor}% al ${t.fecha} (${variacion(t)}) ${etiqueta(t)}`,
    `- Inflacion Lima: ${f1(m.valor)}% mensual (${m.fecha.slice(0, 7)}), ${f1(a.valor)}% a 12 meses (${a.fecha.slice(0, 7)}; ${variacion(a)}) ${etiqueta(a)}`,
    `- Cobre (Banco Mundial): ${Math.round(c.valor)} USD/t en ${c.fecha.slice(0, 7)} (${variacion(c)}) ${etiqueta(c)}`
  ];
}

// Disposicion a pagar observada (--wtp-file): muestra de donde viene y cuantas respuestas hay.
function lineasWtpObservada(opts, w) {
  const L = [`- Disposicion a pagar (WTP): respuestas observadas en ${opts['wtp-file']}${opts.survey ? ` (encuesta ${opts.survey})` : ''}; no es un rango supuesto`];
  if (w && w.n !== undefined) {
    if (opts.survey === 'van-westendorp') L.push('  Regla de prezzio: cada respondiente aporta como disposicion a pagar el punto medio entre su "caro" y su "muy caro"');
    if (opts.survey === 'gabor-granger') L.push('  Regla de prezzio: cada respondiente aporta como disposicion a pagar el precio mas alto que acepto');
    L.push(`  ${w.n} respuestas; mediana ${money(w.median)}; p10-p90: ${money(w.p10)} a ${money(w.p90)}`);
    if (w.skipped) L.push(`  Filas descartadas por no ser un numero positivo o estar incompletas: ${w.skipped}`);
    if (w.inconsistent) L.push(`  Respuestas descartadas por incoherentes: ${w.inconsistent}`);
  } else {
    L.push('  prezzio no devolvio el resumen de las respuestas.');
  }
  return L;
}

function pct(v, base) {
  if (!base) return 'n/d';
  const p = ((v - base) / Math.abs(base)) * 100;
  return `${p >= 0 ? '+' : ''}${p.toFixed(0)}%`;
}

function lineasSensibilidad(tipo, s) {
  const d = etiquetaDelta(s.delta);
  const etOpt = tipo === 'precio' ? 'precio optimo' : 'tasa optima (%)';
  const L = [`--- Sensibilidad (cada supuesto movido -${d}% y +${d}%, el resto fijo) ---`];
  L.push(`Base: utilidad ${money(s.base.utilidad)}, ${etOpt} ${f1(s.base.optimo)}`);
  const ancho = Math.max(...s.filas.map((f) => f.clave.length), 8);
  L.push(`${'Supuesto'.padEnd(ancho)}  ${('-' + d + '%').padEnd(18)}${('+' + d + '%').padEnd(18)}Efecto en utilidad`);
  s.filas.forEach((f, i) => {
    const celda = (x) => `${money(x.utilidad)} (${pct(x.utilidad, s.base.utilidad)})`.padEnd(18);
    L.push(`${f.clave.padEnd(ancho)}  ${celda(f.bajo)}${celda(f.alto)}${money(f.efecto)}${i === 0 ? '  <- mayor' : ''}`);
  });
  L.push(`Optimo en -${d}% / +${d}% por supuesto: ` +
    s.filas.map((f) => `${f.clave} ${f1(f.bajo.optimo)} / ${f1(f.alto.optimo)}`).join('; '));
  if (s.filas.some((f) => f.topado)) L.push('Aviso: lgd es una fraccion y no puede pasar de 1; su movimiento al alza se topo en 1.');
  L.push('Lectura: ordena los supuestos por cuanto mueven la utilidad. No mide incertidumbre real ni dice cual valor usar.');
  L.push('');
  return L;
}

// Regla de lectura: por debajo de esta parte de las replicas, un CUMPLE del promedio se advierte
const CUMPLE_FIRME = 0.8;

function lineasUmbral(u, prob) {
  const L = ['--- Umbral de decision (lo definiste tu) ---'];
  L.push(`- Condicion: ${u.umbral.texto}`);
  L.push(`- Utilidad en el optimo: ${money(u.base.utilidad)} (margen ${money(u.margen)})`);
  L.push(`- Resultado: ${u.cumple ? 'CUMPLE' : 'NO CUMPLE'}`);
  if (u.cumple && prob && prob.pUmbral !== undefined && prob.pUmbral < CUMPLE_FIRME) {
    L.push(`- OJO: cumple en el promedio, pero solo en ${Math.round(prob.pUmbral * 100)}% de las replicas. No lo leas como luz verde.`);
  }
  if (!u.cumple) {
    if (u.alternativas === null) {
      L.push('- Agrega --sensibilidad para ver que supuestos, movidos, acercan la utilidad al umbral.');
    } else if (u.alternativas.length === 0) {
      L.push('- Ningun supuesto movido individualmente dentro del rango de la sensibilidad alcanza el umbral.');
    } else {
      L.push('- Supuestos que, movidos solos, alcanzan el umbral:');
      u.alternativas.forEach((a) => L.push(`  ${a.clave} ${a.cambio}: utilidad ${money(a.utilidad)}`));
    }
  }
  L.push('Lectura: compara el optimo de una simulacion con tu condicion. No es un nivel de confianza ni una recomendacion.');
  L.push('');
  return L;
}

function lineasProbabilidad(tipo, p) {
  const u = tipo === 'precio' ? 'precio' : 'tasa';
  const opt = tipo === 'precio' ? 'el precio optimo' : 'la tasa optima';
  const elOpt = tipo === 'precio' ? 'El precio optimo' : 'La tasa optima';
  const alOpt = tipo === 'precio' ? 'el optimo' : 'la optima';
  const f = (x) => (tipo === 'precio' ? money(x) : `${f1(x)}%`);
  const pc = (x) => `${(x * 100).toFixed(0)}%`;
  const L = [`--- Probabilidades entre replicas (${p.replicas} replicas, mismos supuestos) ---`];
  L.push(`- Utilidad positiva con ${opt} (${f(p.optimoX)}): ${pc(p.pPositiva)} de las replicas`);
  L.push(`- ${elOpt} es el mejor punto en ${pc(p.pMejorEnReplica)} de las replicas (en las demas ganaba otro punto del rango)`);
  if (p.actual) {
    if (p.actual.esElOptimo) L.push(`- Tu ${u} actual (${f(p.actual.x)}) coincide con el optimo: no hay con que compararlo`);
    else {
      L.push(`- Frente a tu ${u} actual (${f(p.actual.x)}): ${alOpt} gana en ${pc(p.actual.pSupera)} de las replicas`);
      L.push(`  Diferencia media de utilidad: ${money(p.actual.diferenciaMedia)}`);
    }
  }
  if (p.pUmbral !== undefined) L.push(`- Cumple tu umbral en ${pc(p.pUmbral)} de las replicas`);
  if (p.replicas < MIN_REPLICAS) L.push(`- Pocas replicas (${p.replicas}): estas probabilidades son gruesas. Sube --runs (al menos ${MIN_REPLICAS}) para afinarlas.`);
  L.push('Lectura: mide la variacion entre replicas del simulador, no la incertidumbre sobre tus supuestos ni lo que pasaria en la realidad.');
  L.push('');
  return L;
}

function lineasCruce(tipo, c) {
  const d = etiquetaDelta(c.delta);
  const pasoEt = (m) => (m === 0 ? 'base' : `${m > 0 ? '+' : '-'}${etiquetaDelta(Math.abs(m) * c.delta)}%`);
  const etOpt = tipo === 'precio' ? 'PRECIO OPTIMO' : 'TASA OPTIMA (%)';
  const L = [`--- Cruce de ${c.a} y ${c.b} (movidos a la vez, de -${etiquetaDelta(2 * c.delta)}% a +${etiquetaDelta(2 * c.delta)}%) ---`];
  const tabla = (titulo, celda) => {
    L.push(titulo);
    L.push(`${(c.a + ' \\ ' + c.b).padEnd(18)}` + c.multiplos.map((m) => pasoEt(m).padStart(10)).join(''));
    c.multiplos.forEach((i, fi) => {
      L.push(pasoEt(i).padEnd(18) + c.multiplos.map((j, ci) => celda(c.celdas[fi][ci]).padStart(10)).join(''));
    });
  };
  tabla(c.umbral ? 'UTILIDAD (* = no cumple tu umbral)' : 'UTILIDAD', (x) => f1(x.utilidad) + (c.umbral && !x.cumple ? '*' : ' '));
  L.push('');
  tabla(etOpt, (x) => f1(x.optimo));
  if (c.umbral) L.push(`Cumplen tu umbral: ${c.cumplen} de ${c.total} combinaciones`);
  L.push(`Centro (ambos en su valor base): utilidad ${money(c.base.utilidad)}, optimo ${f1(c.base.optimo)}`);
  if (c.topado) L.push('Aviso: lgd es una fraccion y no puede pasar de 1; los pasos al alza que la superan se toparon en 1.');
  L.push(`Lectura: cada celda es una simulacion con ambos supuestos movidos a la vez (paso de ${d}%). Son escenarios, no probabilidades: no dice cuales son mas probables.`);
  L.push('');
  return L;
}

function lineasEscenarios(tipo, e) {
  const d = etiquetaDelta(e.delta);
  const etOpt = tipo === 'precio' ? 'precio optimo' : 'tasa optima';
  const L = [`--- Escenarios extremos (todos los supuestos movidos a la vez, ${d}% cada uno) ---`];
  const marca = (x) => (e.umbral ? (x.cumple ? '  cumple' : '  NO cumple') : '');
  const bloque = (titulo, caso) => {
    L.push(titulo);
    caso.pasos.forEach((p) => {
      L.push(`  + ${p.clave} ${p.direccion > 0 ? '+' : '-'}${d}%`.padEnd(24) + `utilidad ${money(p.utilidad)}  ${etOpt} ${f1(p.optimo)}${marca(p)}`);
    });
    L.push(`  Diferencia contra la base: ${money(caso.final.utilidad - e.base.utilidad)} (${pct(caso.final.utilidad, e.base.utilidad)})`);
  };
  L.push(`Base (sin mover nada): utilidad ${money(e.base.utilidad)}  ${etOpt} ${f1(e.base.optimo)}${marca(e.base)}`);
  bloque('Peor caso (cada supuesto movido en contra, sumados uno por vez):', e.peor);
  bloque('Mejor caso (cada supuesto movido a favor, sumados uno por vez):', e.mejor);
  L.push(`Rango de utilidad entre peor y mejor caso: ${money(e.peor.final.utilidad)} a ${money(e.mejor.final.utilidad)}`);
  if (e.peor.topado) L.push('Aviso: lgd es una fraccion y no puede pasar de 1; su movimiento al alza en el peor caso se topo en 1.');
  L.push(`Lectura: son escenarios armados moviendo todos los supuestos ${d}% en un solo sentido: no son el minimo ni el maximo posibles ni tienen probabilidad. El aporte de cada supuesto depende del orden en que se suman.`);
  L.push('');
  return L;
}

const citasFinko = (items) => [...new Set(Object.values(items).map((x) => x.procedencia.cita))];

// tipo: 'precio' | 'tasa'
// finko: { items, avisos }   bsi: Dato de climarket   avisosClimarket: string[]
// sensibilidad: opcional, resultado de lib/sensibilidad.calcular
// umbral: opcional, resultado de lib/umbral.evaluar
// cruce: opcional, resultado de lib/cruce.calcular
// escenarios: opcional, resultado de lib/escenarios.calcular
// preset: opcional, { ruta, delPreset, sobrescritas }
// defectos: solo tasa, valores por defecto de prezzio (undefined si no se pudieron leer)
// probabilidad: opcional, resultado de lib/probabilidad.calcular
function construir({ tipo, opts, result, finko, bsi, avisosClimarket, sensibilidad, umbral, preset, probabilidad, cruce, escenarios, competencia, defectos }) {
  const L = [];
  const bar = '='.repeat(60);
  L.push(bar, `ORACULO - ${tipo === 'precio' ? 'precio optimo' : 'tasa optima'}`, bar, '');

  L.push('--- Supuestos de negocio (los dio quien ejecuta; no son datos de mercado) ---');
  if (preset) {
    L.push(`- Origen: preset ${preset.ruta} (${preset.delPreset.join(', ') || 'ninguno'})` +
      (preset.sobrescritas.length ? `; sobrescritos en la linea de comandos: ${preset.sobrescritas.join(', ')}` : ''));
  }
  if (tipo === 'precio') {
    L.push(`- Rango de precios probado: ${opts.min} a ${opts.max}`);
    if (opts['wtp-file'] !== undefined) L.push(...lineasWtpObservada(opts, result.wtp));
    else L.push(`- Disposicion a pagar (WTP): ${opts.wtp}`);
    L.push(`- Costo unitario: ${opts.cost}`);
    L.push(...equilibrio.lineasSupuestos(opts));
  } else {
    L.push(`- Rango de tasas probado: ${opts.min}% a ${opts.max}%`);
    L.push(`- Costo de fondos: ${opts.funding}% anual`);
    L.push(`- LGD: ${opts.lgd}`);
    L.push(`- PD: ${opts.pd}%`);
    L.push(`- Tasas que aceptan los postulantes (rmax): ${opts.rmax.replace(',', '% a ')}%`);
  }
  L.push('');

  const warnings = [];
  if (tipo === 'tasa') {
    const m = modeloMod.lineas(opts, defectos);
    L.push(...m.lineas);
    if (m.usanDefecto > 0) warnings.push(`${m.usanDefecto} parametro(s) del modelo usan el valor por defecto de prezzio, no un dato tuyo (ver "Parametros del modelo").`);
  }

  L.push('--- Resultados de la simulacion (prezzio) ---');
  if (tipo === 'precio') {
    const { revenue, profit } = result.best;
    L.push(`- Precio que maximiza ingreso: ${money(revenue.price)} (compran ${f1(revenue.pmfScore)}%)`);
    L.push(`- Precio que maximiza utilidad: ${money(profit.price)} (compran ${f1(profit.pmfScore)}%)`);
    L.push(`  Utilidad esperada por cliente: ${money(profit.expectedProfit)}`);
    const pr = profit.range && profit.range.expectedProfit;
    if (pr) L.push(`  Rango p10-p90 de la utilidad: ${money(pr.p10)} a ${money(pr.p90)}`);
    if (result.plateau) L.push(`- Meseta de utilidad: ${money(result.plateau.min)} a ${money(result.plateau.max)}`);
    if (profit.price <= num(opts, 'min') || profit.price >= num(opts, 'max')) {
      warnings.push('El optimo cae en el borde del rango probado: ampliar el rango.');
    }
  } else {
    const o = result.optimalByProfit;
    L.push(`- Tasa que maximiza utilidad: ${f1(o.rate * 100)}%`);
    L.push(`  Aceptacion (take-up): ${f1(o.takeUp * 100)}% | PD efectiva: ${f1(o.avgPd * 100)}%`);
    L.push(`  Utilidad por postulante: ${money(o.profitPerApplicant)}`);
    L.push(`  (interes ${money(o.interestPerApplicant)}, fondeo -${money(o.fundingPerApplicant)}, ` +
      `perdida -${money(o.lossPerApplicant)}, opex -${money(o.opexPerApplicant)})`);
    L.push(`- Modelo rentable: ${result.profitable ? 'si' : 'no'}`);
    if (result.optimumAtEdge) warnings.push('El optimo cae en el borde del rango probado: ampliar el rango.');
  }
  // Los avisos de prezzio llegan en ingles (salida JSON). El del borde se omite si ya se agrego el nuestro.
  const bordeAvisado = warnings.some((w) => w.startsWith('El optimo cae en el borde'));
  if (Array.isArray(result.notes)) {
    result.notes.filter((n) => !(bordeAvisado && n.includes('optimum is at an end'))).forEach((n) => warnings.push(translateLine(n)));
  }
  if (tipo === 'precio' && opts['wtp-file'] !== undefined && result.wtp && result.wtp.n < POCAS_RESPUESTAS) {
    warnings.push(`Solo ${result.wtp.n} respuestas de disposicion a pagar (prezzio avisa por debajo de ${POCAS_RESPUESTAS}): la curva de demanda es gruesa.`);
  }
  L.push('');

  if (tipo === 'precio') {
    const eq = equilibrio.resultados(opts, result);
    L.push(...eq.lineas);
    eq.avisos.forEach((w) => warnings.push(w));
  }

  if (probabilidad) L.push(...lineasProbabilidad(tipo, probabilidad));
  if (sensibilidad) L.push(...lineasSensibilidad(tipo, sensibilidad));
  if (cruce) L.push(...lineasCruce(tipo, cruce));
  if (escenarios) L.push(...lineasEscenarios(tipo, escenarios));
  if (umbral) L.push(...lineasUmbral(umbral, probabilidad));
  if (competencia) {
    const c = competenciaMod.lineas(competencia, opts, { precioOptimo: tipo === 'precio' ? result.best.profit.price : undefined });
    L.push(...c.lineas);
    c.avisos.forEach((w) => warnings.push(w));
  }

  L.push('--- Contexto de mercado real (no altera la simulacion) ---');
  L.push(`- Basket Stress Index ${bsi.pais} (climarket): ${bsi.valor} - ${lecturaBsi(bsi)} ${etiqueta(bsi)}`);
  L.push(`  Consultado el ${bsi.fecha} (hace ${bsi.procedencia.edadDias} dias). ${bsi.disclaimer}`);
  L.push(...lineasFinko(finko.items));
  L.push('- Brecha regional vs Lima: no disponible (climarket solo da el BSI nacional en esta consulta)');
  if (tipo === 'tasa') {
    L.push(`- Comparar: tu costo de fondos supuesto es ${opts.funding}%; la tasa de referencia BCRP es ${finko.items.pe_tasa_referencia_bcrp.valor}%. ` +
      'No son lo mismo: el costo de fondos de tu entidad lo defines tu.');
  }
  L.push('');

  finko.avisos.forEach((w) => warnings.push(w));
  if (Object.values(finko.items).some((x) => x.procedencia.modo === 'local')) {
    warnings.push('Hay datos de finko en modo local: pueden estar desactualizados (ver la fecha de cada dato).');
  }
  avisosClimarket.forEach((w) => warnings.push(w));
  if (bsi.procedencia.modo === 'snapshot' && bsi.procedencia.edadDias > STALE_DAYS) {
    warnings.push(`El snapshot del BSI tiene ${bsi.procedencia.edadDias} dias: definir CLIMARKET_API_KEY para consultarlo en vivo.`);
  }
  warnings.push('La simulacion compara escenarios con clientes sinteticos; no predice ventas ni defaults. Validar con datos reales.');

  L.push('--- Fuentes (citas sugeridas por finko) ---');
  citasFinko(finko.items).forEach((c) => L.push(`- ${c}`));
  L.push('');
  L.push('--- Advertencias ---');
  warnings.forEach((w) => L.push(`- ${w}`));
  L.push('');
  L.push(`Seed: ${opts.seed || '1'} | Runs: ${result.runs || opts.runs || RUNS_POR_DEFECTO[tipo]} | Generado: ${new Date().toISOString().slice(0, 10)}`);
  L.push(bar);
  return L.join('\n');
}

module.exports = { construir, FINKO_IDS };
