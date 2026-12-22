// Resto de la salida en castellano: experiment, survey, temporadas, el aprendizaje de learn y los comandos de prezzio-credit
// (stress, stress por rangos, losses, calibrate y las lineas extra del barrido de tasas). Mismo contrato que es-results.js.
const { fit } = require('./es-results');

const x = (re, es) => [re, es];
const UNIT = { revenue: 'ingreso', profit: 'ganancia' };
const u = k => UNIT[k] || k;
// El bloque "Supuestos, no mediciones" y los cierres largos de credito
const CIERRE_STRESS = 'Supuestos, no mediciones: una prueba de estrés muestra cuánto se mueve la respuesta, no lo que va a pasar. Cambia juntos el fondeo, el riesgo, la pérdida y la selección adversa; no modela sectores, ingresos ni impagos que se mueven juntos.';

const EXPERIMENT = [
  x(/^Price experiment: (.*) visitors see one price each, (\d+) candidate prices \((.*)\), (\d+) simulated experiments$/, 'Experimento de precios: $1 visitantes ven un precio cada uno, $2 precios candidatos ($3), $4 experimentos simulados'),
  x(/^Truth \((.*) simulated customers\): best price (\$[\d.]+) → (.*) (revenue|profit) per visitor\. Within 2% of the best: (.*)\.$/, (m, n, p, v, k, near) => `La verdad (${n} clientes simulados): mejor precio ${p} → ${v} de ${u(k)} por visitante. A menos del 2% del mejor: ${near}.`),
  [/^ {2}Strategy( *) {2}Value\/visitor.*$/, (l) => fit(l.replace(/^ {2}Strategy( *)/, (m, sp) => `  ${'Método'.padEnd(8 + sp.length)}`), [['Value/visitor', 'Valor/visit.'], ['Of the best', 'Del mejor'], ['Lost/visitor', 'Pérd./visit.'], ['At a near-best price', 'Cerca del óptimo'], ['Found it by the end', 'Lo halló al final']])],
  [/^ {2}visitors( +)(.*)$/, (m, sp, rest) => `  ${'visitas'.padEnd(8 + sp.length)}${rest}`],
  x(/^Chance of recommending a near-best price after N visitors:$/, 'Probabilidad de recomendar un precio casi óptimo tras N visitantes:'),
  [/^Visitors needed for 90% confidence: (.*)$/, (m, r) => `Visitantes necesarios para un 90% de confianza: ${r.replace(/ not reached/g, ' no se alcanza')}`],
  x(/^Cost of experimenting: (.*) loses (.*) per visitor \((.*)%\) against always charging the best price\.$/, 'Costo de experimentar: $1 pierde $2 por visitante ($3%) frente a cobrar siempre el mejor precio.'),
  x(/^⚠ No strategy finds a near-best price with 90% confidence in this many visitors: the best prices are too close to tell apart, or you need more visitors\.$/, '⚠ Ningún método halla un precio casi óptimo con un 90% de confianza con tantos visitantes: los mejores precios están demasiado cerca para distinguirlos, o necesitas más visitantes.'),
  x(/^This measures how costly and slow it is to find the price by testing, in the market you assumed: the real market may be easier or harder\.$/, 'Esto mide cuánto cuesta y cuánto tarda hallar el precio probando, en el mercado que supusiste: el mercado real puede ser más fácil o más difícil.')
];

const LEARN_REST = [
  [/^\s+Price\s+Buyers\s+95% interval\s+(Profit|Revenue)\s+95% interval\s+P\(best\)$/, (m, k) => `  ${'Precio'.padStart(8)}  ${'Compran'.padStart(7)}  ${'interv. 95%'.padEnd(13)}  ${(k === 'Profit' ? 'Ganancia' : 'Ingreso').padStart(9)}  ${'interv. 95%'.padEnd(21)}  P(mejor)`],
  x(/^With a single price the shape of the WTP distribution cannot be tested: add results at other prices\.$/, 'Con un solo precio no se puede probar la forma de la distribución del WTP: añade resultados a otros precios.'),
  x(/^⚠ The data push the WTP scale to the edge of what is explored \(x0\.1 to x10\): your assumption is far from what happened\. Revisit --wtp\.$/, '⚠ Los datos empujan la escala de WTP al borde de lo explorado (x0.1 a x10): tu supuesto está lejos de lo que pasó. Revisa --wtp.'),
  x(/^⚠ The shape of the assumed WTP distribution does not fit (.*): a single scale cannot fix it\. Revisit --wtp \/ --distribution, or the observations\.$/, '⚠ La forma de la distribución de WTP supuesta no encaja en $1: una sola escala no lo arregla. Revisa --wtp / --distribution, o las observaciones.'),
  x(/^⚠ Fewer than 100 people in total: the posterior is mostly your prior\.$/, '⚠ Menos de 100 personas en total: el resultado a posteriori es sobre todo tu supuesto inicial.')
];

const SURVEY = [
  x(/^Gabor-Granger survey · (\d+) respondents · (\d+) price levels(.*)$/, (m, n, l, c) => `Encuesta Gabor-Granger · ${n} encuestados · ${l} niveles de precio${c.replace(' · cost ', ' · costo ')}`),
  [/^\s+Price\s+Would buy\s+Revenue.*$/, l => fit(l, [['Price', 'Precio'], ['Would buy', 'Compraría'], ['Revenue', 'Ingreso'], ['Profit', 'Ganancia']])],
  x(/^Best tested price by (profit|revenue): (.*)\. Only the tested prices are known; to try prices in between: prezzio sweep MIN MAX --wtp-file FILE --survey gabor-granger$/, (m, k, p) => `Mejor precio probado por ${u(k)}: ${p}. Solo se conocen los precios probados; para probar precios intermedios: prezzio sweep MÍN MÁX --wtp-file ARCHIVO --survey gabor-granger`),
  x(/^Van Westendorp survey · (\d+) respondents$/, 'Encuesta Van Westendorp · $1 encuestados'),
  [/^ {2}(Point of marginal cheapness \(PMC\)|Optimal price point \(OPP\)|Indifference price point \(IPP\)|Point of marginal expensiveness \(PME\)):\s+(\S+(?: found)?)\s+(.*)$/, (m, k, v, c) => {
    const K = { 'Point of marginal cheapness (PMC)': 'Punto de baratura marginal (PMC)', 'Optimal price point (OPP)': 'Precio óptimo (OPP)', 'Indifference price point (IPP)': 'Precio de indiferencia (IPP)', 'Point of marginal expensiveness (PME)': 'Punto de carestía marginal (PME)' }[k];
    const C = { 'below this many see quality doubts': 'por debajo de esto muchos dudan de la calidad', 'fewest people reject the price': 'es el precio que menos gente rechaza', 'as many call it cheap as expensive': 'tantos lo ven barato como caro', 'above this it is too expensive for most': 'por encima de esto es demasiado caro para la mayoría' }[c] || c;
    return `  ${(K + ':').padEnd(36)}${v.replace('not', 'no').padEnd(8)}   ${C}`;
  }],
  x(/^Range of acceptable prices: not found \(the curves do not cross: check the answers\)$/, 'Rango de precios aceptables: no se encontró (las curvas no se cruzan: revisa las respuestas)'),
  x(/^Range of acceptable prices: (.*)$/, 'Rango de precios aceptables: $1'),
  x(/^This is where people object least, not what maximises profit: to see revenue and profit, simulate it:$/, 'Aquí es donde la gente objeta menos, no lo que maximiza la ganancia: para ver ingreso y ganancia, simúlalo:'),
  x(/^\s+prezzio sweep MIN MAX --wtp-file FILE --survey van-westendorp --cost N$/, '  prezzio sweep MÍN MÁX --wtp-file ARCHIVO --survey van-westendorp --cost N'),
  [/^WTP data: (.*)$/, (m, r) => `Datos de WTP: ${r.replace('Gabor-Granger survey', 'encuesta Gabor-Granger').replace('Van Westendorp survey', 'encuesta Van Westendorp').replace('column "', 'columna "').replace(' · median ', ' · mediana ').replace(' · 10th–90th percentile ', ' · percentil 10–90 ').replace(' · smoothed', ' · suavizado')}`],
  x(/^ℹ (\d+) row\(s\) skipped \((.*)\)\.$/, (m, n, why) => `ℹ ${n} fila(s) omitida(s) (${why === 'not a positive number' ? 'no es un número positivo' : 'respuestas incompletas o ilegibles'}).`),
  x(/^ℹ (\d+) respondent\(s\) excluded: answers not in order \(too cheap <= cheap <= expensive <= too expensive\)\.$/, 'ℹ $1 encuestado(s) excluido(s): respuestas fuera de orden (muy barato <= barato <= caro <= muy caro).'),
  x(/^ℹ (\d+) respondent\(s\) answered no to a price and yes to a higher one \(counted at their highest yes\)\.$/, 'ℹ $1 encuestado(s) dijeron que no a un precio y que sí a uno más alto (se cuentan en su sí más alto).'),
  x(/^⚠ Only (\d+) respondents: treat the result as a hint \(a survey of 100\+ is much steadier\)\.$/, '⚠ Solo $1 encuestados: toma el resultado como una pista (una encuesta de más de 100 es mucho más estable).')
];

const SEASONS = [
  [/^Seasonal price sweep (\$[\d.]+–\$[\d.]+) · (\d+) prices · (\d+) runs × (\d+) agents · (.*)$/, (m, r, n, runs, ag, rest) => `Barrido de precios por temporada ${r} · ${n} precios · ${runs} repeticiones × ${ag} clientes simulados · ${rest.replace(' · cost ', ' · costo ').replace(' · features: ', ' · funcionalidades: ').replace(/^segmented WTP \((\d+) segments\)/, 'WTP por segmentos ($1 segmentos)').replace(/^observed WTP/, 'WTP observado')}`],
  x(/^(\d+) seasons · (\d+) months(.*)$/, (m, s, mo, rest) => `${s} temporadas · ${mo} meses${rest.replace(/ · (.*) potential customers in a month of demand 1/, ' · $1 clientes potenciales en un mes de demanda 1')}`),
  [/^ {2}Season( *) +Months\s+Demand.*$/, l => fit(l.replace(/^ {2}Season( *)/, (m, sp) => `  ${'Temporada'.padEnd(6 + sp.length)}`), [['Months', 'Meses'], ['Demand', 'Demanda'], ['Price', 'Precio'], ['Buy', 'Compra'], ['profit / cust\\.', 'gan. / cliente'], ['revenue / cust\\.', 'ingr. / cliente'], ['profit / month', 'gan. / mes'], ['revenue / month', 'ingr. / mes'], ['Sold / supply', 'Vend. / oferta']])],
  x(/^Best single price for the whole year: (\$[\d.]+)\s+\((profit|revenue) (.*) (over the year)(, per potential customer of a month of demand 1)?\)$/, (m, p, k, v, y, per) => `Mejor precio único para todo el año: ${p}  (${u(k)} ${v} en el año${per ? ', por cliente potencial de un mes de demanda 1' : ''})`),
  x(/^Charging the best price in each season: (.*) over the year(, per potential customer of a month of demand 1)?(.*)$/, (m, v, per, g) => `Cobrando el mejor precio en cada temporada: ${v} en el año${per ? ', por cliente potencial de un mes de demanda 1' : ''}${g}`),
  x(/^After the yearly fixed cost of (.*): (.*) with one price, (.*) by season$/, 'Tras el costo fijo anual de $1: $2 con un solo precio, $3 por temporada'),
  x(/^\s+↳ each season runs the same prices and seeds; months weigh the seasons\. It rests on your WTP, demand and supply assumptions\.$/, '  ↳ cada temporada usa los mismos precios y semillas; los meses ponderan las temporadas. Depende de tus supuestos de WTP, demanda y oferta.'),
  x(/^ℹ Your seasons differ only in demand: more or fewer customers do not change the best price unless you cap what you can sell \(supply\)\.$/, 'ℹ Tus temporadas solo se diferencian en la demanda: más o menos clientes no cambian el mejor precio salvo que limites lo que puedes vender (oferta).'),
  x(/^ℹ In a season marked "sells out" you sell all your supply: there the price is set by what you have, not by demand\.$/, 'ℹ En una temporada marcada "se agota" vendes toda tu oferta: ahí el precio lo fija lo que tienes, no la demanda.'),
  x(/^Tip: the seasons rest on the wtpScale, demand and supply you assumed for each one\. Check them against last year's sales by month before trusting the gain\.$/, 'Consejo: las temporadas dependen del wtpScale, la demanda y la oferta que supusiste para cada una. Contrástalos con las ventas del año pasado mes a mes antes de fiarte de la ganancia.')
];

const RIVAL = [
  [/^Rival: charges (\S+) today and reacts by "(.*?)"(.*)$/, (m, p, r, t) => `Rival: cobra ${p} hoy y reacciona con "${r}"${t.replace(' to your change from ', ' ante tu cambio desde ').replace(', never below ', ', nunca por debajo de ').replace(' (the "Rival" column)', ' (la columna "Rival")').replace(/: at (\S+) it charges (\S+)/, ': a $1 cobra $2')}`],
  x(/^⚠ With a rival that follows your increases \("(.*)"\) the best price runs to the top of the range: the gap between you never changes, so raising looks free\. Real rivals rarely follow every increase; compare with --rival-reaction "(.*)"\.$/, '⚠ Con un rival que sigue tus subidas ("$1") el mejor precio corre hasta el tope del rango: la distancia entre ustedes nunca cambia, así que subir parece gratis. Los rivales reales rara vez siguen cada subida; compara con --rival-reaction "$2".')
];

const pc = '([\\d.]+%)';
const CREDIT_MORE = [
  x(/^Repeat business counted: (\d+) loans at most per borrower, (\d+)% of those who finish the term borrow again\. Profit is per applicant over all their loans, (discounted in time|not discounted in time)\.$/, (m, n, p, d) => `Se cuenta el negocio repetido: como máximo ${n} préstamos por prestatario, el ${p}% de quienes terminan el plazo vuelve a pedir. La ganancia es por solicitante sobre todos sus préstamos, ${d === 'discounted in time' ? 'descontada en el tiempo' : 'sin descontar en el tiempo'}.`),
  x(/^Timing counted: (.*)\.$/, (m, r) => `Se cuenta el calendario: ${r.replace(/cash flows discounted at (.*)% a year \(the origination cost is paid today\)/, 'flujos descontados al $1% anual (el costo de originación se paga hoy)').replace(/(.*)% a year of the borrowers who have not defaulted repay the whole balance early/, '$1% anual de los prestatarios que no han incumplido paga todo el saldo por adelantado')}.`),
  x(/^Total profit at that rate \(market (.*)\): (.*)$/, 'Ganancia total a esa tasa (mercado $1): $2'),
  x(/^WARNING: no rate in this range is profitable\. Check funding cost, LGD, PD or the range\.$/, 'AVISO: ninguna tasa de este rango es rentable. Revisa el costo de fondeo, la LGD, la PD o el rango.'),
  x(/^WARNING: no rate in this range is profitable on average\. Check funding cost, LGD, PD or the range\.$/, 'AVISO: ninguna tasa de este rango es rentable en promedio. Revisa el costo de fondeo, la LGD, la PD o el rango.'),
  x(/^WARNING: the optimum is at the edge of the range \(legal cap (.*)%\)\.$/, 'AVISO: el óptimo está en el extremo del rango (tope legal $1%).'),
  x(/^WARNING: the optimum is at the edge of the range: widen the range\.$/, 'AVISO: el óptimo está en el extremo del rango: amplía el rango.'),
  // stress con escenarios
  x(/^Stress test: rates (.*) · base \+ (\d+) scenario\(s\) · (\d+) runs$/, 'Prueba de estrés: tasas $1 · base + $2 escenario(s) · $3 repeticiones'),
  [/^Scenario( *) {2}funding.*$/, l => fit(l.replace(/^Scenario( *)/, (m, sp) => `${'Escen.'.padEnd(8 + sp.length)}`), [['funding', 'fondeo'], ['best rate', 'mejor tasa'], ['take-up', 'acepta.'], ['PD booked', 'PD otorg.'], ['profit/applicant', 'ganancia/solic.']])],
  x(/^Profit per applicant by rate:$/, 'Ganancia por solicitante según la tasa:'),
  [/^ {2}rate\s+.*worst\s+max regret$/, l => fit(l, [['rate', 'tasa'], ['worst', 'peor'], ['max regret', 'máx. arrep.']])],
  x(/^Best worst case: (.*) \(profit at least (.*) per applicant in every scenario; the worst is "(.*)"\)$/, 'Mejor peor caso: $1 (ganancia de al menos $2 por solicitante en todos los escenarios; el peor es "$3")'),
  x(/^Least regret: {4}(.*) \(never more than (.*) below the best rate of any scenario\)$/, 'Menor arrepentimiento: $1 (nunca más de $2 por debajo de la mejor tasa de cualquier escenario)'),
  x(/^No rate in this range earns money in every scenario: there is no rate that holds up\. Do not read the least-regret rate as a recommendation to lend\.$/, 'Ninguna tasa de este rango gana dinero en todos los escenarios: no hay una tasa que aguante. No leas la tasa de menor arrepentimiento como una recomendación de prestar.'),
  x(/^No rate is profitable in: (.*)\.$/, 'Ninguna tasa es rentable en: $1.'),
  x(/^Other assumptions changed by a scenario:$/, 'Otros supuestos que cambia un escenario:'),
  [/^ {2}(.+?): ((?:highest accepted rate between|PD sensitivity|cost per loan|repeat probability) .*)$/, (m, n, r) => `  ${n}: ${r.replace('highest accepted rate between ', 'tasa máxima aceptada entre ').replace(' and ', ' y ').replace('PD sensitivity ', 'sensibilidad de la PD ').replace('cost per loan ', 'costo por préstamo ').replace('repeat probability ', 'probabilidad de repetir ')}`],
  x(/^Note: (.*) hit the allowed limit of the parameter and was capped\.$/, 'Nota: $1 llegó al límite permitido del parámetro y se recortó.'),
  x(/^The preset scenarios are illustrative shifts of YOUR base assumptions: adverse = funding \+3 points, PD x2, LGD \+0\.15, rho \+0\.2; severe = funding \+6 points, PD x3\.75, LGD \+0\.30, rho \+0\.4\. Replace them with the scenarios you fear \(--scenario\)\.$/, 'Los escenarios predefinidos son desplazamientos ilustrativos de TUS supuestos base: adverse = fondeo +3 puntos, PD x2, LGD +0.15, rho +0.2; severe = fondeo +6 puntos, PD x3.75, LGD +0.30, rho +0.4. Reemplázalos por los escenarios que temes (--scenario).'),
  x(/^Assumptions, not measurements: a stress test shows how much the answer moves, not what will happen\. It changes funding, risk, loss and adverse selection together; it does not model sectors, revenue or defaults that move together\.$/, CIERRE_STRESS),
  // stress por rangos
  x(/^Stress by ranges: rates (.*) · (\d+) combinations drawn uniformly from your ranges · (\d+) runs each(.*)$/, (m, r, n, runs, seed) => `Estrés por rangos: tasas ${r} · ${n} combinaciones sorteadas de forma uniforme dentro de tus rangos · ${runs} repeticiones cada una${seed.replace(' · seed ', ' · semilla ')}`),
  x(/^Your ranges \(no defaults: they are what you do not know\):$/, 'Tus rangos (sin valores por defecto: son lo que no sabes):'),
  [/^ {2}(funding|median PD|LGD|rho|PD sensitivity|cost per loan|repeat probability|shift of --rmax \(points\)): (.* to .*)$/, (m, k, r) => `  ${{ funding: 'fondeo', 'median PD': 'PD mediana', LGD: 'LGD', rho: 'rho', 'PD sensitivity': 'sensibilidad de la PD', 'cost per loan': 'costo por préstamo', 'repeat probability': 'probabilidad de repetir', 'shift of --rmax (points)': 'desplazamiento de --rmax (puntos)' }[k]}: ${r.replace(' to ', ' a ')}`],
  x(/^Profit per applicant across the (\d+) combinations:$/, 'Ganancia por solicitante en las $1 combinaciones:'),
  [/^ {2}rate\s+P10\s+median\s+P90\s+loses money.*$/, l => fit(l, [['rate', 'tasa'], ['median', 'mediana'], ['loses money', 'pierde'], ['max regret', 'máx. arrep.']])],
  x(/^Best median: {2}(.*) \(median (.*), from (.*) at P10 to (.*) at P90\)$/, 'Mejor mediana:        $1 (mediana $2, de $3 en P10 a $4 en P90)'),
  x(/^Best P10: {5}(.*) \(in 9 of 10 combinations it earns at least (.*); median (.*)\)$/, 'Mejor P10:            $1 (en 9 de cada 10 combinaciones gana al menos $2; mediana $3)'),
  x(/^Least regret: (.*) \(never more than (.*) below the best rate of any combination\)$/, 'Menor arrepentimiento: $1 (nunca más de $2 por debajo de la mejor tasa de cualquier combinación)'),
  x(/^Warning: one of these rates is at the edge of the range tested; widen the sweep before trusting it\.$/, 'Aviso: una de estas tasas está en el extremo del rango probado; amplía el barrido antes de fiarte.'),
  x(/^Note: some combinations hit the allowed limit of (.*) and were capped\.$/, 'Nota: algunas combinaciones llegaron al límite permitido de $1 y se recortaron.'),
  x(/^The ranges are yours: the output only shows how much the answer moves inside them, not what will happen\. P10 and P90 are the 10th and 90th percentile of the combinations drawn, not of real outcomes\. "base" is your base assumption\.$/, 'Los rangos son tuyos: la salida solo muestra cuánto se mueve la respuesta dentro de ellos, no lo que va a pasar. P10 y P90 son los percentiles 10 y 90 de las combinaciones sorteadas, no de resultados reales. "base" es tu supuesto base.'),
  // losses
  x(/^Simulated defaults: rates (.*) · (\d+) simulated portfolios · defaults (independent|move together \(correlation (.*)\))$/, (m, r, n, d, c) => `Impagos simulados: tasas ${r} · ${n} carteras simuladas · los impagos ${d === 'independent' ? 'son independientes' : `se mueven juntos (correlación ${c})`}`),
  [/^ {2}rate\s+take-up\s+expected\s+mean.*$/, l => fit(l, [['rate', 'tasa'], ['take-up', 'acepta.'], ['expected', 'esperada'], ['mean', 'media'], ['P\\(loss\\)', 'P(pérd.)'], ['defaults mean / P95', 'impagos media / P95']])],
  x(/^Best rate by mean profit: (.*) -> (.*) per applicant \(P5 (.*), P95 (.*)\)\.$/, 'Mejor tasa por ganancia media: $1 -> $2 por solicitante (P5 $3, P95 $4).'),
  x(/^Best rate by P5 \(a bad year\): (.*) -> (.*) per applicant at the 5th percentile\.$/, 'Mejor tasa por P5 (un mal año): $1 -> $2 por solicitante en el percentil 5.'),
  x(/^The tail changes the choice: the rate that is best on average is not the one that holds up best in a bad year\.$/, 'La cola cambia la elección: la tasa que es mejor en promedio no es la que mejor aguanta un mal año.'),
  x(/^P5 and P95 are the 5th and 95th percentile of the profit per applicant across the simulated portfolios; P\(loss\) is the share of them that lose money\. "expected" is the value the plain sweep gives\. The correlation is an assumption: a snapshot of a portfolio does not measure it\. With --agents small, the luck of each loan matters too\.$/, 'P5 y P95 son los percentiles 5 y 95 de la ganancia por solicitante entre las carteras simuladas; P(pérd.) es la parte de ellas que pierde dinero. "esperada" es el valor que da el barrido simple. La correlación es un supuesto: una foto de una cartera no la mide. Con --agents pequeño, también pesa la suerte de cada préstamo.'),
  // calibrate
  x(/^Calibration from (\d+) rate bands: (.*) applicants, (.*) booked, (.*) defaulted within 12 months$/, 'Calibración con $1 tramos de tasa: $2 solicitantes, $3 otorgados, $4 incumplieron en 12 meses'),
  x(/^Assumed, NOT estimated: (.*), (max-pd .*|approve everyone)$/, (m, a, b) => `Supuesto, NO estimado: ${a}, ${b === 'approve everyone' ? 'se aprueba a todos' : b}`),
  x(/^Estimated:$/, 'Estimado:'),
  x(/^ {2}rmax range +(.*)$/, (m, r) => `  ${'rango de rmax'.padEnd(16)}${r}`),
  x(/^ {2}median PD +(.*)$/, (m, r) => `  ${'PD mediana'.padEnd(16)}${r.replace('WEAK', 'DÉBIL')}`),
  x(/^ {2}rho +(.*)$/, (m, r) => `  ${'rho'.padEnd(16)}${r.replace('WEAK', 'DÉBIL')}`),
  [/^ {2}rate\s+applicants\s+take-up obs \/ fit.*$/, l => fit(l, [['rate', 'tasa'], ['applicants', 'solicit.'], ['take-up obs / fit', 'acepta. obs / aj.'], ['default obs / fit', 'impago obs / aj.']])],
  x(/^Deviance (.*) on (\d+) degrees of freedom \(near the degrees of freedom or below: the model reproduces the bands\)\.$/, 'Deviancia $1 con $2 grados de libertad (cerca de los grados de libertad o por debajo: el modelo reproduce los tramos).'),
  x(/^Deviance (.*) on (\d+) degrees of freedom \(WELL ABOVE the degrees of freedom: the model does NOT reproduce these bands, so do not use the estimates\)\.$/, 'Deviancia $1 con $2 grados de libertad (MUY POR ENCIMA de los grados de libertad: el modelo NO reproduce estos tramos, así que no uses las estimaciones).'),
  x(/^If you change what is assumed, the fit stays about as good and the estimates move:$/, 'Si cambias lo que se supone, el ajuste queda casi igual de bueno y las estimaciones se mueven:'),
  [/^ {2}pd-sigma\s+pd-sensitivity.*$/, l => fit(l, [['median PD', 'PD mediana'], ['deviance', 'deviancia']])],
  x(/^Use it: {2}prezzio-credit (.*)$/, 'Úsalo:  prezzio-credit $1'),
  x(/^What aggregates can and cannot tell you: take-up by rate identifies the acceptance range well\. The default rates identify only the average level of default and how it rises with the rate, so the median, the dispersion and rho are not separable: they depend on the two assumptions above, and the table shows by how much\.$/, 'Lo que los agregados pueden y no pueden decirte: la aceptación por tasa identifica bien el rango de aceptación. Las tasas de impago solo identifican el nivel promedio de impago y cómo sube con la tasa, así que la mediana, la dispersión y rho no se pueden separar: dependen de los dos supuestos de arriba, y la tabla muestra cuánto.'),
  x(/^It also assumes the applicants in each rate band are comparable \(rates assigned at random, or the same population\)\. If you price by risk, a high rate goes to risky applicants anyway and the bands are not comparable: do not trust rho\.$/, 'También supone que los solicitantes de cada tramo de tasa son comparables (tasas asignadas al azar, o la misma población). Si fijas el precio según el riesgo, la tasa alta va a los solicitantes riesgosos de todos modos y los tramos no son comparables: no te fíes de rho.'),
  [/^(.*\S)  no rate in the range is profitable$/, '$1  ninguna tasa del rango es rentable'],
  [/^Cannot read config (.*?): (.*)$/, (m, f, e) => `No se puede leer la configuración ${f}: ${e.replace(/^ENOENT: no such file or directory, open (.*)$/, 'el archivo no existe ($1)').replace(/^EISDIR: .*$/, 'es una carpeta, no un archivo')}`]
];

// Las marcas al final de una fila de credito ("<- best median, best P10, least regret")
const MARKS = { 'best worst case': 'mejor peor caso', 'least regret': 'menor arrepentimiento', 'best mean': 'mejor media', 'best P5': 'mejor P5', 'best median': 'mejor mediana', 'best P10': 'mejor P10', 'max revenue': 'máx. ingreso' };
const SUFFIXES = [
  [/<- .*$/, tail => tail.replace(/best worst case|least regret|best mean|best P5|best median|best P10|max revenue/g, k => MARKS[k])],
  [/ sells out$/, ' se agota'], [/ · observed WTP/, ' · WTP observado']
];

module.exports = { RIVAL, EXPERIMENT, LEARN_REST, SURVEY, SEASONS, CREDIT_MORE, SUFFIXES };
