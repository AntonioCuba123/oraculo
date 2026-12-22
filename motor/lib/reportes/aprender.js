// Reporte de aprender: que dicen los resultados reales sobre cuanto pagan los clientes (prezzio learn).
//
// La posterior combina tu supuesto previo de disposicion a pagar con lo observado. Con pocos datos
// domina el supuesto previo. No predice ventas: compara precios con clientes sinteticos ajustados a lo observado.

const { money, f1 } = require('../formato');

const MIN_PERSONAS = 100; // mismo umbral con que prezzio avisa que la posterior es sobre todo el supuesto previo
const pc = (v) => `${Number(v).toFixed(0)}%`;
const x = (v) => `x${v >= 10 ? v.toFixed(1) : v.toFixed(2)}`;

function construir({ opts, result, origen }) {
  const L = [];
  const bar = '='.repeat(60);
  const avisos = [];
  L.push(bar, 'ORACULO - aprender la disposicion a pagar', bar, '');

  L.push('--- Supuestos de negocio (los dio quien ejecuta; no son datos de mercado) ---');
  L.push(`- Rango de precios a predecir: ${opts.min} a ${opts.max}`);
  L.push(`- Disposicion a pagar supuesta (punto de partida): ${opts.wtp}`);
  L.push(`- Costo unitario: ${opts.cost}`);
  L.push('');

  L.push('--- Resultados reales (los diste tu) ---');
  if (origen.tipo === 'cotizaciones') {
    const r = origen.resumen;
    L.push(`- Origen: cotizaciones de ${origen.ruta}: ${r.ganadas} ganadas, ${r.perdidas} perdidas` +
      (r.sinRespuesta ? `, ${r.sinRespuesta} sin respuesta (excluidas: no se sabe si aceptaban)` : ''));
  } else {
    L.push('- Origen: --observado');
  }
  result.observations.forEach((o) => L.push(`- A ${money(o.price)}: ${o.buyers} de ${o.total} (${pc((o.buyers / o.total) * 100)})`));
  L.push('');

  const sc = result.posterior.scale;
  L.push('--- Que aprendio el modelo ---');
  const sd = result.prior.logSd;
  L.push(`- Confianza en tu supuesto previo (--prior-sd): ${sd}${opts['prior-sd'] === undefined ? ' (defecto de prezzio, no es dato tuyo)' : ''}`);
  L.push(`- Escala de la disposicion a pagar: ${x(sc.median)} lo supuesto (intervalo 95%: ${x(sc.low)} a ${x(sc.high)})`);
  const wr = result.posterior.wtpRange;
  if (wr) {
    L.push(`- Tu rango ${money(wr.assumed[0])} a ${money(wr.assumed[1])} pasa a ser aprox ${money(wr.median[0])} a ${money(wr.median[1])} ` +
      `(95%: ${money(wr.low[0])}-${money(wr.low[1])} hasta ${money(wr.high[0])}-${money(wr.high[1])})`);
  }
  L.push('');

  L.push('--- Ajuste a lo observado (que dice el modelo, despues de aprender, de cada resultado) ---');
  result.fit.forEach((f) => {
    L.push(`- ${money(f.price)}: observado ${pc(f.observed)}; modelo ${pc(f.predicted.mean)} (95%: ${pc(f.predicted.low)} a ${pc(f.predicted.high)}) ${f.misfit ? 'NO AJUSTA' : 'consistente'}`);
  });
  L.push('');

  if (result.predictions) {
    L.push(`--- Prediccion (utilidad por cliente potencial, intervalo 95%) ---`);
    L.push(`${'Precio'.padStart(10)}  ${'Compran'.padStart(8)}  ${'Intervalo'.padEnd(10)}  ${'Utilidad'.padStart(10)}  ${'Intervalo'.padEnd(23)}  Mejor`);
    result.predictions.forEach((p) => {
      L.push(`${money(p.price).padStart(10)}  ${pc(p.pmfScore.mean).padStart(8)}  ${(pc(p.pmfScore.low) + ' a ' + pc(p.pmfScore.high)).padEnd(10)}  ` +
        `${money(p.expected.mean).padStart(10)}  ${(money(p.expected.low) + ' a ' + money(p.expected.high)).padEnd(23)}  ${pc(p.probBest * 100)}${p.price === result.best.price ? '  <- mayor' : ''}`);
    });
    L.push(`- Mejor precio entre los probados: ${money(result.best.price)} (es el mejor en ${pc(result.best.probBest * 100)} de la posterior). Solo se conocen los precios probados.`);
    L.push('');
  }

  const personas = result.observations.reduce((a, o) => a + o.total, 0);
  if (personas < MIN_PERSONAS) avisos.push(`Solo ${personas} personas o cotizaciones en total (prezzio avisa por debajo de ${MIN_PERSONAS}): la posterior es sobre todo tu supuesto previo, no lo observado.`);
  if (result.observations.length === 1) avisos.push('Hay un solo precio observado: no se puede probar la forma de la distribucion. Agrega resultados en otros precios.');
  if (result.edge) avisos.push('Los datos empujan la escala al borde de lo explorado (x0.1 a x10): tu supuesto esta muy lejos de lo que paso. Revisa --wtp.');
  const malos = result.fit.filter((f) => f.misfit);
  if (malos.length) avisos.push(`La distribucion supuesta no ajusta en ${malos.map((f) => money(f.price)).join(', ')}: una sola escala no lo corrige. Revisa --wtp o los resultados.`);
  if (origen.tipo === 'cotizaciones') {
    avisos.push('Las cotizaciones solo incluyen a quienes pidieron cotizacion, y el precio cotizado puede cubrir alcances distintos: no es una muestra de todos tus clientes posibles. Usa el precio al que se cerro o rechazo.');
  }
  avisos.push('Compara precios con clientes sinteticos ajustados a lo observado; no predice ventas. Validar con mas datos reales.');

  L.push('--- Advertencias ---');
  avisos.forEach((w) => L.push(`- ${w}`));
  L.push('');
  L.push(`Seed: ${opts.seed || '1'} | Generado: ${new Date().toISOString().slice(0, 10)}`);
  L.push(bar);
  return L.join('\n');
}

module.exports = { construir, MIN_PERSONAS };
