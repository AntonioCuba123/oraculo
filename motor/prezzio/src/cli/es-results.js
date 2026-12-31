// Resultados de `prezzio` en castellano: cada regla traduce una linea de la salida humana (nunca json ni csv).
// El ingles no se toca: el motor y los comandos siguen escribiendo ingles y src/cli/i18n.js traduce la linea al imprimirla.
// LINES: gana la primera regla que encaja. Los numeros, precios y nombres que escribe el usuario pasan tal cual.
const WORD = { revenue: 'ingreso', profit: 'ganancia', 'lifetime profit': 'ganancia en toda la vida del cliente' };
const w = x => WORD[x] || x;

// Un encabezado de tabla conserva su ancho: la palabra nueva se alinea a la derecha dentro del mismo hueco
const fit = (line, pairs) => pairs.reduce((l, [en, es]) => l.replace(new RegExp(`(\\s*)${en}(?=\\s|$)`), m => es.padStart(m.length)), line);

const LINES = [
  // --- un precio ---
  [/^Price: (\$[\d.,]+)$/, 'Precio: $1'],
  [/^Features: (.*)$/, 'Funcionalidades: $1'],
  [/^Simulated WTP: (.*)$/, (m, x) => `WTP simulado (cuánto pagarían): ${x.replace(/^segmented \((\d+) segments?\)/, 'por segmentos ($1 segmentos)').replace(/^observed WTP/, 'observado')}`],
  [/^Runs: (\d+) × (\d+) agents$/, 'Repeticiones: $1 × $2 clientes simulados'],
  [/^PMF Score: ([\d.]+%) mean \((.*)\)$/, 'Puntaje PMF: $1 de media ($2)'],
  [/^PMF Score: (.*)$/, 'Puntaje PMF (quién compra): $1'],
  [/^Buy: (\d+) of (\d+) agents \(maybe: (\d+), no-buy: (\d+)\)$/, 'Compran: $1 de $2 clientes simulados (quizá: $3, no compran: $4)'],
  [/^Quality Score: (.*)$/, 'Puntaje de calidad: $1'],
  [/^Expected revenue per potential customer: (.*) mean \((.*)\)$/, 'Ingreso esperado por cliente potencial: $1 de media ($2)'],
  [/^Expected profit per potential customer: (.*) mean \((.*)\)$/, 'Ganancia esperada por cliente potencial: $1 de media ($2)'],
  [/^Expected revenue per potential customer: (.*)$/, 'Ingreso esperado por cliente potencial: $1'],
  [/^Expected profit per potential customer: (.*?) \(unit margin (.*)\)$/, 'Ganancia esperada por cliente potencial: $1 (margen por unidad $2)'],
  [/^Expected profit per potential customer: (.*)$/, 'Ganancia esperada por cliente potencial: $1'],
  [/^(\S*)⚠ The price is below the cost: every sale loses money\.$/, '$1⚠ El precio está por debajo del costo: cada venta pierde dinero.'],
  [/^\[!\] The price is below the cost: every sale loses money\.$/, '[!] El precio está por debajo del costo: cada venta pierde dinero.'],
  [/^Break-even: never \(the price does not cover the unit cost\)$/, 'Punto de equilibrio: nunca (el precio no cubre el costo por unidad)'],
  [/^Break-even: (.*) units \(unit margin (.*), fixed cost (.*)\)$/, 'Punto de equilibrio: $1 unidades (margen por unidad $2, costo fijo $3)'],
  [/^Expected buyers: (.*) of (.*) potential customers$/, 'Compradores esperados: $1 de $2 clientes potenciales'],
  [/^Expected buyers: (.*) of (.*) mean \((.*)\)$/, 'Compradores esperados: $1 de $2 de media ($3)'],
  [/^Expected net profit: (.*) mean \((.*)\)$/, 'Ganancia neta esperada: $1 de media ($2)'],
  [/^Expected net profit: (.*) → covers the fixed cost$/, 'Ganancia neta esperada: $1 → cubre el costo fijo'],
  [/^Expected net profit: (.*) → does NOT cover the fixed cost$/, 'Ganancia neta esperada: $1 → NO cubre el costo fijo'],
  [/^Expected net profit: (.*)$/, 'Ganancia neta esperada: $1'],
  [/^Probability of covering the fixed cost: (.*) of simulated cohorts$/, 'Probabilidad de cubrir el costo fijo: $1 de los grupos simulados'],
  [/^\s+Add --market-size to compare break-even units with expected buyers\.$/, '  Añade --market-size para comparar las unidades de equilibrio con los compradores esperados.'],
  [/^\s+↳ P10–P90 varies across simulated cohorts; it does not include uncertainty in your WTP assumption\.$/, '  ↳ P10–P90 varía entre grupos simulados de clientes; no incluye la incertidumbre de tu supuesto de WTP.'],
  [/^\(Seed (\d+): the result is reproducible\)$/, '(Semilla $1: el resultado se puede reproducir)'],
  [/^\(Base seed (\d+): the result is reproducible\)$/, '(Semilla base $1: el resultado se puede reproducir)'],
  [/^\(Base seed (\d+): the sweep is reproducible\)$/, '(Semilla base $1: el barrido se puede reproducir)'],
  [/^\(Stochastic result: varies between runs; use --seed N to fix it\)$/, '(Resultado aleatorio: cambia entre corridas; usa --seed N para fijarlo)'],
  [/^ {2}(.{18}) ([\d.]+)% buy$/, '  $1 compra el $2%'],
  [/^By segment:$/, 'Por segmento:'],
  [/^By segment at (\$[\d.]+):$/, 'Por segmento a $1:'],
  [/^(\s+)(.*?)\s+([\d.]+%) of market · ([\d.]+)% buy$/, (m, s, name, share, buy) => `${s}${name.padEnd(18)} ${share.padStart(6)} del mercado · compra el ${buy}%`],
  [/^Must-have: (.*)$/, (m, x) => `Indispensables: ${x.replace(/\(offered\)/g, '(lo ofreces)').replace(/\(NOT offered\)/g, '(NO lo ofreces)')}`],
  [/^\s+(\d+) of (\d+) agents \((.*)\) need a must-have you do not offer: they never buy$/, '  $1 de $2 clientes simulados ($3) necesitan un indispensable que no ofreces: nunca compran'],
  [/^\s+Using an alternative: (.*)% buy · others: (.*)$/, (m, a, o) => `  Usan una alternativa: compra el ${a}% · los demás: ${o === 'none' ? 'ninguno' : o.replace(/^([\d.]+)% buy/, 'compra el $1%')}`],
  [/^Alternative: (\d+)% of customers use one today; switching costs (.*)$/, (m, s, rest) => `Alternativa: el ${s}% de los clientes usa una hoy; cambiarse cuesta ${rest.replace(' and they stop paying ', ' y dejan de pagar ').replace(' → they face an effective price of ', ' → enfrentan un precio efectivo de ').replace(' (the rest face ', ' (el resto enfrenta ').replace(' → they face the price plus ', ' → enfrentan el precio más ').replace(' → they face the price minus ', ' → enfrentan el precio menos ')}`],
  // --- el cierre de un precio ---
  [/^Bottom line: at (\S+), about (\d+)% of the simulated customers buy, worth (\S+) of revenue per potential customer\. Add --cost to see profit\. This rests on your WTP assumption; check it with real customers\.$/,
    'En resumen: a $1, compra cerca del $2% de los clientes simulados, lo que vale $3 de ingreso por cliente potencial. Añade --cost para ver la ganancia. Esto depende de tu supuesto de WTP; compruébalo con clientes reales.'],
  [/^Bottom line: at (\S+) every sale loses (\S+)\. Raise the price or cut the unit cost\. This rests on your WTP assumption; check it with real customers\.$/,
    'En resumen: a $1 cada venta pierde $2. Sube el precio o baja el costo por unidad. Esto depende de tu supuesto de WTP; compruébalo con clientes reales.'],
  [/^Bottom line: at (\S+) the price equals the unit cost, so nothing is earned per sale\. Raise the price or cut the unit cost\. This rests on your WTP assumption; check it with real customers\.$/,
    'En resumen: a $1 el precio es igual al costo por unidad, así que no se gana nada por venta. Sube el precio o baja el costo por unidad. Esto depende de tu supuesto de WTP; compruébalo con clientes reales.'],
  [/^Bottom line: at (\S+), about (\d+)% buy and each potential customer is worth (\S+) of profit on average\. This rests on your WTP assumption; check it with real customers\.$/,
    'En resumen: a $1 compra cerca del $2% y cada cliente potencial vale $3 de ganancia en promedio. Esto depende de tu supuesto de WTP; compruébalo con clientes reales.'],
  [/^Bottom line: at (\S+) the margin is (\S+) per sale, but only (\d+)% buy, so there is no profit per potential customer\. This rests on your WTP assumption; check it with real customers\.$/,
    'En resumen: a $1 el margen es $2 por venta, pero solo compra el $3%, así que no hay ganancia por cliente potencial. Esto depende de tu supuesto de WTP; compruébalo con clientes reales.'],
  // --- suscripciones ---
  [/^Lifetime \(churn (.*?) a month(.*?), (\d+) months(.*?)\): (\S+) per buyer, ([\d.]+) months on average$/,
    (m, c, mid, h, disc, ltv, mo) => `Vida del cliente (abandono ${c} al mes${mid.replace(' at this price, ', ' a este precio, ').replace(/ at (\$)/, ' a $1')}, ${h} meses${disc.replace(', discount ', ', descuento ').replace(' a month', ' al mes')}): ${ltv} por comprador, ${mo} meses en promedio`],
  [/^\s+CAC (\S+): (.*)$/, (m, cac, rest) => `  CAC ${cac}: ${rest.replace('free acquisition', 'adquisición gratis').replace(/pays back in (\d+) months?/, (x, n) => `se recupera en ${n} ${n === '1' ? 'mes' : 'meses'}`).replace('never pays back within the horizon', 'nunca se recupera dentro del horizonte').replace('⚠ each buyer costs more than they', '⚠ cada comprador cuesta más de lo que').replace(/\bbring in\b/, 'deja')}`],
  [/^Profit per potential customer over the horizon: (\S+) mean \((.*)\)$/, 'Ganancia por cliente potencial en el horizonte: $1 de media ($2)'],
  [/^Profit per potential customer over the horizon: (.*)$/, (m, x) => `Ganancia por cliente potencial en el horizonte: ${x.replace('; net of the fixed cost with ', '; neta del costo fijo con ').replace(' potential customers: ', ' clientes potenciales: ').replace(' → covers it', ' → lo cubre').replace(' → does NOT cover it', ' → NO lo cubre')}`],
  [/^\s+\(no --cost: the lifetime value is revenue; add --cost for margin\)$/, '  (sin --cost: el valor de vida es ingreso; añade --cost para ver el margen)'],
  [/^Lifetime net profit: (.*) mean \((.*)\); covers the fixed cost in (\d+)% of simulated cohorts$/, 'Ganancia neta en toda la vida: $1 de media ($2); cubre el costo fijo en el $3% de los grupos simulados'],
  // --- barrido de precios ---
  [/^Price sweep (\$[\d.]+–\$[\d.]+) · (\d+) prices · (\d+) runs × (\d+) agents · (.*)$/, (m, r, n, runs, ag, rest) => `Barrido de precios ${r} · ${n} precios · ${runs} repeticiones × ${ag} clientes simulados · ${rest.replace(/ · cost /, ' · costo ').replace(/ · features: /, ' · funcionalidades: ').replace(/^segmented WTP \((\d+) segments\)/, 'WTP por segmentos ($1 segmentos)').replace(/^lognormal WTP P5–P95/, 'WTP lognormal P5–P95')}`],
  [/^\s+Price\s+PMF\s+Revenue.*$/, (l) => fit(l, [['Price', 'Precio'], ['Revenue', 'Ingreso'], ['Profit', 'Ganancia'], ['BE units', 'Equilib.'], ['Net profit', 'Gan. neta'], ['P\\(BE\\)', 'P(eq.)'], ['Rival', 'Rival']]).replace('Bar: profit', 'Barra: ganancia').replace('Bar: revenue', 'Barra: ingreso')],
  [/^Price that maximizes revenue:\s+(\$[\d.]+)\s+\((.*) per potential customer\)$/, 'Precio que maximiza el ingreso:   $1  ($2 por cliente potencial)'],
  [/^Price that maximizes profit:\s+(\$[\d.]+)\s+\((.*) per potential customer\)$/, 'Precio que maximiza la ganancia: $1  ($2 por cliente potencial)'],
  [/^Price that maximizes lifetime profit: (\$[\d.]+)\s+\((.*) per potential customer over (\d+) months; LTV (.*) per buyer\)$/, 'Precio que maximiza la ganancia en toda la vida del cliente: $1  ($2 por cliente potencial en $3 meses; LTV $4 por comprador)'],
  [/^Near-optimal zone \(≥98% of max (profit|revenue)\): (.*)$/, (m, k, z) => `Zona casi óptima (≥98% del máximo de ${w(k)}): ${z}`],
  [/^Spread at (\$[\d.]+) \((profit|revenue) per potential customer\): (.*)$/, (m, p, k, b) => `Dispersión a ${p} (${w(k)} por cliente potencial): ${b}`],
  [/^\s+↳ varies across (\d+) simulated cohorts of (\d+) agents; it does not include uncertainty in your WTP assumption\.$/, '  ↳ varía entre $1 grupos simulados de $2 clientes; no incluye la incertidumbre de tu supuesto de WTP.'],
  [/^⚠ No price in this range yields a positive profit with that cost and WTP\.$/, '⚠ Ningún precio de este rango da una ganancia positiva con ese costo y ese WTP.'],
  [/^⚠ No price in this range makes money over the horizon with this churn and CAC\.$/, '⚠ Ningún precio de este rango gana dinero en el horizonte con este abandono y este CAC.'],
  [/^⚠ No price in this range covers the fixed cost with (.*) potential customers\.$/, '⚠ Ningún precio de este rango cubre el costo fijo con $1 clientes potenciales.'],
  [/^At (\$[\d.]+): (.*) expected buyers of (.*) → net profit (.*) \(covers the fixed cost in (\d+)% of simulated cohorts\)\.$/, 'A $1: $2 compradores esperados de $3 → ganancia neta $4 (cubre el costo fijo en el $5% de los grupos simulados).'],
  [/^Break-even at (\$[\d.]+): (.*)\. Add --market-size to compare with expected buyers\.$/, (m, p, u) => `Punto de equilibrio a ${p}: ${u === 'never' ? 'nunca' : u.replace(' units', ' unidades')}. Añade --market-size para compararlo con los compradores esperados.`],
  [/^ℹ With --step (.*) the last price evaluated is (\$[\d.]+) \(you asked for up to (\$[\d.]+)\)\.$/, 'ℹ Con --step $1 el último precio evaluado es $2 (pediste hasta $3).'],
  [/^⚠ An? optimum is at an end of the evaluated range: widen it to confirm there is no better price outside\.$/, '⚠ El óptimo está en un extremo del rango evaluado: amplíalo para confirmar que no hay un mejor precio fuera.'],
  [/^⚠ The optimum is at an end of the evaluated range: widen it to confirm there is no better price outside\.$/, '⚠ El óptimo está en un extremo del rango evaluado: amplíalo para confirmar que no hay un mejor precio fuera.'],
  // --- sensibilidad al WTP / reaccion del rival ---
  [/^Price sensitivity (\$[\d.]+–\$[\d.]+) · (\d+) prices · (\d+) runs × (\d+) agents · (\d+) (rival reactions|WTP scenarios)(.*)$/, (m, r, n, runs, ag, k, kind, cost) => `Sensibilidad del precio ${r} · ${n} precios · ${runs} repeticiones × ${ag} clientes simulados · ${k} ${kind === 'WTP scenarios' ? 'escenarios de WTP' : 'reacciones del rival'}${cost.replace(' · cost ', ' · costo ')}`],
  [/^\s+Price .*Worst\s+Max regret$/, (l) => fit(l, [['Price', 'Precio'], ['Worst', 'Peor'], ['Max regret', 'Máx. arrep.']])],
  [/^Best (profit|revenue|lifetime profit) price in each scenario \(per potential customer\):$/, (m, k) => `Mejor precio por ${w(k)} en cada escenario (por cliente potencial):`],
  [/^Price that holds up if your WTP assumption is wrong:$/, 'Precio que aguanta si tu supuesto de WTP está equivocado:'],
  [/^Price that holds up whichever way the rival reacts:$/, 'Precio que aguanta reaccione como reaccione el rival:'],
  [/^\s+Best worst case: (\$[\d.]+) \((profit|revenue|lifetime profit) is at least (.*) in every scenario\)$/, (m, p, k, v) => `  Mejor peor caso:       ${p} (la ${w(k)} es al menos ${v} en todos los escenarios)`],
  [/^\s+Least regret:\s+(\$[\d.]+) \(never more than (.*) below the best price of any scenario\)$/, '  Menor arrepentimiento: $1 (nunca más de $2 por debajo del mejor precio de cualquier escenario)'],
  [/^The best price is (\$[\d.]+) in every scenario: (.*) does not change the answer\.$/, (m, p, x) => `El mejor precio es ${p} en todos los escenarios: ${x === 'your WTP range' ? 'tu rango de WTP' : 'cómo reaccione el rival'} no cambia la respuesta.`],
  [/^The best price moves from (\$[\d.]+) to (\$[\d.]+) depending on the WTP range: the assumption matters, so check it against real customers\.$/, 'El mejor precio va de $1 a $2 según el rango de WTP: el supuesto importa, compruébalo con clientes reales.'],
  [/^The best price moves from (\$[\d.]+) to (\$[\d.]+) depending on how the rival reacts: watch what it did the last time someone moved\.$/, 'El mejor precio va de $1 a $2 según cómo reaccione el rival: mira qué hizo la última vez que alguien movió su precio.']
];

// Marcas al final de una fila: se cambian en cualquier linea
const SUFFIXES = [
  [/◀ max revenue, max profit/g, '◀ máx. ingreso, máx. ganancia'],
  [/◀ max revenue/g, '◀ máx. ingreso'], [/◀ max profit/g, '◀ máx. ganancia'], [/◀ max lifetime profit/g, '◀ máx. ganancia de vida'],
  [/◀ best worst case/g, '◀ mejor peor caso'], [/◀ least regret/g, '◀ menor arrepentimiento'],
  [/<- max volume/, '<- máx. volumen'], [/<- max profit/, '<- máx. ganancia'],
  [/(\s)never(\s*)$/, '$1nunca$2'],
  [/ · near-optimal /, ' · casi óptimo ']
];

module.exports = { LINES, SUFFIXES, fit, w };
