// Castellano del servidor MCP: las descripciones de las herramientas, sus avisos y sus errores.
// Solo cambia cuando el idioma es es (PREZZIO_LANG=es o el idioma del sistema); el ingles sale identico por defecto.
// Los nombres de las herramientas y de los parametros, y las claves del JSON, no se traducen nunca.
// Cada par es [ingles, castellano]; un "{}" en el ingles es un trozo cualquiera y "{1}", "{2}"... lo vuelven a poner.
const lang = require('./cli/lang');

const PAIRS = [
  ['Simulate a price or a loan rate with synthetic customers. The user\'s assumptions (what customers would pay, cost of funds, loss given default, the rates applicants accept) are REQUIRED inputs: ask the user for them, never invent them, and repeat them when you report results. Results compare scenarios; they are not predictions.',
   'Simula un precio o la tasa de un préstamo con clientes sintéticos. Los supuestos del usuario (cuánto pagarían los clientes, el costo de fondeo, la pérdida en caso de impago, las tasas que aceptarían los solicitantes) son datos OBLIGATORIOS: pídeselos al usuario, nunca los inventes y repítelos cuando informes los resultados. Los resultados comparan escenarios; no son predicciones.'],
  // price_sweep
  ['Sweep a range of prices and find the one that maximizes revenue and the one that maximizes profit, with synthetic customers. REQUIRES the user\'s assumption about what customers would pay (wtp_min, wtp_max): ask for it, never invent it. Results depend mostly on that assumption.',
   'Recorre un rango de precios y encuentra el que maximiza el ingreso y el que maximiza la ganancia, con clientes sintéticos. REQUIERE el supuesto del usuario sobre cuánto pagarían los clientes (wtp_min, wtp_max): pídelo, nunca lo inventes. Los resultados dependen sobre todo de ese supuesto.'],
  ['Lowest amount a customer would pay (the user\'s assumption)', 'Monto más bajo que pagaría un cliente (supuesto del usuario)'],
  ['Highest amount a customer would pay (the user\'s assumption)', 'Monto más alto que pagaría un cliente (supuesto del usuario)'],
  ['Lowest price to test', 'Precio más bajo a probar'],
  ['Highest price to test', 'Precio más alto a probar'],
  ['Price step (default: a tenth of the range)', 'Paso entre precios (por defecto: una décima parte del rango)'],
  ['Cost per unit sold; adds profit. Ask the user', 'Costo por unidad vendida; suma la ganancia. Pregúntaselo al usuario'],
  ['Features the product offers (optional; without them only price is evaluated)', 'Funcionalidades que ofrece el producto (opcional; sin ellas solo se evalúa el precio)'],
  ['Repetitions to average (default {})', 'Repeticiones que se promedian (por defecto {1})'],
  ['Synthetic customers per run (default {})', 'Clientes sintéticos por corrida (por defecto {1})'],
  ['Seed for reproducible results (default {})', 'Semilla para resultados reproducibles (por defecto {1})'],
  ['Size of ONE cohort of potential customers, not a monthly inflow (optional): adds expected buyers and the net profit of that cohort over the horizon. The user\'s assumption',
   'Tamaño de UNA cohorte de clientes potenciales, no un flujo mensual (opcional): suma los compradores esperados y la ganancia neta de esa cohorte en el horizonte. Supuesto del usuario'],
  ['Fixed cost over the period (optional; needs market_size to matter). The user\'s assumption', 'Costo fijo del período (opcional; necesita market_size para pesar). Supuesto del usuario'],
  ['Share of customers lost each month, 0 to 1 (optional): turns on the lifetime value (LTV, LTV/CAC, payback). The user\'s assumption: ask for it',
   'Parte de los clientes que se pierde cada mes, de 0 a 1 (opcional): activa el valor de cada cliente en el tiempo (LTV, LTV/CAC, repago). Supuesto del usuario: pídelo'],
  ['Months counted for the lifetime value (default 12; needs churn_monthly)', 'Meses que cuentan en el valor de cada cliente (por defecto 12; necesita churn_monthly)'],
  ['Monthly discount rate for the lifetime value (default 0; needs churn_monthly)', 'Tasa de descuento mensual para el valor de cada cliente (por defecto 0; necesita churn_monthly)'],
  ['Cost to acquire one buyer: adds LTV/CAC and the payback period (needs churn_monthly)', 'Costo de conseguir un comprador: suma LTV/CAC y el período de repago (necesita churn_monthly)'],
  ['Churn depends on the price: monthly churn added per +100% of price over churn_ref_price (0.015 is 1.5 points; needs churn_monthly and churn_ref_price)',
   'La fuga depende del precio: fuga mensual que se suma por cada +100% de precio sobre churn_ref_price (0.015 son 1.5 puntos; necesita churn_monthly y churn_ref_price)'],
  ['Price at which churn_monthly was observed (goes with churn_slope)', 'Precio al que se observó churn_monthly (va con churn_slope)'],
  // price_check
  ['Evaluate ONE price: the share of synthetic customers who would buy, with the spread across runs. REQUIRES the user\'s assumption about what customers would pay (wtp_min, wtp_max): ask for it, never invent it.',
   'Evalúa UN precio: la parte de los clientes sintéticos que compraría, con la dispersión entre corridas. REQUIERE el supuesto del usuario sobre cuánto pagarían los clientes (wtp_min, wtp_max): pídelo, nunca lo inventes.'],
  ['Price to evaluate', 'Precio a evaluar'],
  ['Features offered (optional)', 'Funcionalidades que ofreces (opcional)'],
  ['Repetitions (default {})', 'Repeticiones (por defecto {1})'],
  ['Seed (default {})', 'Semilla (por defecto {1})'],
  ['Cost per unit sold (optional; the lifetime value counts margin when it is given). Ask the user', 'Costo por unidad vendida (opcional; el valor de cada cliente cuenta el margen cuando se da). Pregúntaselo al usuario'],
  // rate_sweep
  ['Sweep the annual interest rate of a loan and find the rate with the highest expected profit per applicant, accounting for applicants who leave at high rates and for adverse selection (the good borrowers leave first). REQUIRES the user\'s assumptions: cost of funds, loss given default and the range of rates applicants would accept. Ask for them, never invent them. All rates are in percent per year.',
   'Recorre la tasa de interés anual de un préstamo y encuentra la tasa con la mayor ganancia esperada por solicitante, contando a los solicitantes que se van con tasas altas y la selección adversa (los buenos pagadores se van primero). REQUIERE los supuestos del usuario: costo de fondeo, pérdida en caso de impago y el rango de tasas que aceptarían los solicitantes. Pídelos, nunca los inventes. Todas las tasas van en porcentaje anual.'],
  ['Lowest annual rate to test, %', 'Tasa anual más baja a probar, %'],
  ['Highest annual rate to test, %', 'Tasa anual más alta a probar, %'],
  ['Annual cost of funds, % (the user\'s assumption)', 'Costo de fondeo anual, % (supuesto del usuario)'],
  ['Loss given default, % of the balance lost when a borrower defaults (the user\'s assumption)', 'Pérdida en caso de impago, % del saldo que se pierde cuando un prestatario no paga (supuesto del usuario)'],
  ['Lowest annual rate any applicant would accept, % (the user\'s assumption)', 'Tasa anual más baja que aceptaría un solicitante, % (supuesto del usuario)'],
  ['Highest annual rate any applicant would accept, % (the user\'s assumption)', 'Tasa anual más alta que aceptaría un solicitante, % (supuesto del usuario)'],
  ['Rate step in percentage points (default 1)', 'Paso de la tasa en puntos porcentuales (por defecto 1)'],
  ['Loan principal (default {})', 'Monto del préstamo (por defecto {1})'],
  ['Term in months (default {})', 'Plazo en meses (por defecto {1})'],
  ['Cost per loan granted (default {})', 'Costo por préstamo otorgado (por defecto {1})'],
  ['Median 12-month default probability, % (default {})', 'Probabilidad de impago a 12 meses (mediana), % (por defecto {1})'],
  ['Correlation between tolerating high rates and being risky, -1..1; it drives adverse selection (default {})', 'Correlación entre tolerar tasas altas y ser riesgoso, -1..1; impulsa la selección adversa (por defecto {1})'],
  ['Policy: reject applicants above this default probability, % (default: no limit)', 'Política: rechazar a los solicitantes por encima de esta probabilidad de impago, % (por defecto: sin límite)'],
  ['Legal or policy cap on the rate, % (default: none)', 'Tope legal o de política sobre la tasa, % (por defecto: ninguno)'],
  ['Applicants per run (default {})', 'Solicitantes por corrida (por defecto {1})'],
  ['Annual rate, %, that brings each month\'s interest, funding and loss to today (optional, default 0 = undiscounted). The user\'s assumption: the return asked of capital, not the cost of funds. The cost per loan is paid today and is not discounted',
   'Tasa anual, %, que trae a hoy el interés, el fondeo y la pérdida de cada mes (opcional, por defecto 0 = sin descontar). Supuesto del usuario: el retorno que se le pide al capital, no el costo de fondeo. El costo por préstamo se paga hoy y no se descuenta'],
  ['Annual probability, %, that a borrower who has not defaulted repays the whole balance early (optional, default 0 = never). The user\'s assumption: look at the last cohorts',
   'Probabilidad anual, %, de que un prestatario que no ha caído en impago pague todo el saldo por adelantado (opcional, por defecto 0 = nunca). Supuesto del usuario: mira las últimas cohortes'],
  ['Share of borrowers who finish the term without default and borrow again, 0 to 1 (optional, default 0 = off). The user\'s assumption: one number, it does not depend on the rate',
   'Parte de los prestatarios que terminan el plazo sin impago y vuelven a pedir prestado, de 0 a 1 (opcional, por defecto 0 = apagado). Supuesto del usuario: un solo número, no depende de la tasa'],
  ['Loans counted per borrower, the first included (default 1; needs repeat_prob above 0)', 'Préstamos que se cuentan por prestatario, el primero incluido (por defecto 1; necesita repeat_prob mayor que 0)'],
  ['Cost of a repeat loan (default: opex_per_loan; needs repeat_prob above 0)', 'Costo de un préstamo repetido (por defecto: opex_per_loan; necesita repeat_prob mayor que 0)'],
  ['Points of annual rate taken off a repeat loan, % (default 0; needs repeat_prob above 0)', 'Puntos de tasa anual que se rebajan a un préstamo repetido, % (por defecto 0; necesita repeat_prob mayor que 0)'],
  // rate_stress
  ['Stress test of a loan rate: runs the rate sweep under the user\'s base assumptions and under worse scenarios, and finds the rate that still earns money in all of them (best worst case) and the rate with the least regret. REQUIRES the same user assumptions as rate_sweep. Scenarios SHIFT those assumptions: use the presets "adverse" and "severe" (illustrative: funding +3/+6 points, default probability x2/x3.75, LGD +15/+30 points, rho +0.2/+0.4) only if the user has no scenarios of their own, and say that they are illustrative; otherwise ask the user which conditions they fear. If no rate earns money in every scenario the result says so: do not present the least-regret rate as a recommendation to lend.',
   'Prueba de estrés de la tasa de un préstamo: corre el barrido de tasas con los supuestos base del usuario y con escenarios peores, y encuentra la tasa que aún gana en todos (mejor peor caso) y la tasa con menor arrepentimiento. REQUIERE los mismos supuestos del usuario que rate_sweep. Los escenarios DESPLAZAN esos supuestos: usa los predefinidos "adverse" y "severe" (ilustrativos: fondeo +3/+6 puntos, probabilidad de impago x2/x3.75, LGD +15/+30 puntos, rho +0.2/+0.4) solo si el usuario no tiene escenarios propios, y di que son ilustrativos; si no, pregúntale qué condiciones teme. Si ninguna tasa gana en todos los escenarios, el resultado lo dice: no presentes la tasa de menor arrepentimiento como una recomendación de prestar.'],
  ['Instead of scenarios: draw this many combinations (1 to {}) uniformly from "ranges", all on the same applicants, and report P10, median and P90 of each rate\'s profit. Goes with "ranges" and replaces "presets" and "scenarios"',
   'En lugar de escenarios: saca esta cantidad de combinaciones (de 1 a {1}) de manera uniforme de "ranges", todas sobre los mismos solicitantes, e informa P10, mediana y P90 de la ganancia de cada tasa. Va con "ranges" y reemplaza a "presets" y "scenarios"'],
  ['The user\'s ranges of what is not known, each [low, high]: no range has a default, ask for them. Percent for the *_pct keys, plain numbers for the rest; rmax_add_pct is added to both ends of the accepted-rate range',
   'Los rangos del usuario de lo que no se sabe, cada uno [bajo, alto]: ningún rango tiene un valor por defecto, pídelos. Porcentaje para las claves *_pct, números simples para el resto; rmax_add_pct se suma a ambos extremos del rango de tasas aceptadas'],
  ['Illustrative preset scenarios (default: adverse and severe, when no custom scenario is given)', 'Escenarios predefinidos ilustrativos (por defecto: adverse y severe, cuando no se da un escenario propio)'],
  ['The user\'s own scenarios, each a shift of the base assumptions', 'Los escenarios propios del usuario, cada uno un desplazamiento de los supuestos base'],
  ['Exactly one of add, mul, set (a number). add and set are in the unit of the field (percentage points for *_pct); mul multiplies.', 'Exactamente uno entre add, mul, set (un número). add y set van en la unidad del campo (puntos porcentuales para *_pct); mul multiplica.'],
  ['Moves or scales BOTH ends of the range of the highest rate applicants accept: add in percentage points (-10 = 10 points lower) or mul. No set: use the rmax_* inputs for another range',
   'Mueve o escala AMBOS extremos del rango de la tasa más alta que aceptan los solicitantes: add en puntos porcentuales (-10 = 10 puntos menos) o mul. No hay set: usa los datos rmax_* para otro rango'],
  ['Shift of the rise of default probability per +10 points of rate (a fraction): add, mul or set', 'Desplazamiento del aumento de la probabilidad de impago por cada +10 puntos de tasa (una fracción): add, mul o set'],
  ['Shift of the cost per loan: add, mul or set', 'Desplazamiento del costo por préstamo: add, mul o set'],
  ['Shift of the share of borrowers who come back (a fraction; needs repeat_prob and cycles above 1 in the base)', 'Desplazamiento de la parte de prestatarios que vuelven (una fracción; necesita repeat_prob y cycles mayor que 1 en la base)'],
  // rate_losses
  ['Simulated defaults for a loan rate: instead of charging every loan its average default probability, builds many portfolios in which each loan defaults or not, and reports the mean, the 5th and 95th percentile (a bad year) of the profit per applicant, the share of portfolios that lose money, and the best rate by mean and by P5. default_correlation says how much defaults move together through a shared shock: it does not change the expected loss, only its spread. REQUIRES the same user assumptions as rate_sweep plus default_correlation (0 = independent; a snapshot of a portfolio does not measure it, so ask the user, and if they have no figure run several values such as 0, 0.1 and 0.3 and say they are illustrative). The tail can change the choice: say so when tail_changes_the_rate is true. One shared shock for one period, not a path through time.',
   'Impagos simulados para la tasa de un préstamo: en lugar de cobrarle a cada préstamo su probabilidad de impago promedio, arma muchas carteras en las que cada préstamo cae o no en impago, e informa la media, los percentiles 5 y 95 (un mal año) de la ganancia por solicitante, la parte de carteras que pierden dinero y la mejor tasa por media y por P5. default_correlation dice cuánto se mueven juntos los impagos por un choque compartido: no cambia la pérdida esperada, solo su dispersión. REQUIERE los mismos supuestos del usuario que rate_sweep más default_correlation (0 = independientes; una foto de la cartera no la mide, así que pregúntaselo al usuario, y si no tiene una cifra corre varios valores como 0, 0.1 y 0.3 y di que son ilustrativos). La cola puede cambiar la elección: dilo cuando tail_changes_the_rate sea true. Un solo choque compartido en un solo período, no una trayectoria en el tiempo.'],
  ['How much defaults move together, 0 to 0.99 (0 = independent). The user\'s assumption: it is not measured by a snapshot of a portfolio', 'Cuánto se mueven juntos los impagos, de 0 a 0.99 (0 = independientes). Supuesto del usuario: no la mide una foto de la cartera'],
  ['Simulated portfolios (default 300, at most 2000)', 'Carteras simuladas (por defecto 300, como máximo 2000)'],
  // rate_calibrate
  ['Fit the loan-rate model to a portfolio from AGGREGATES by rate band (no loan-level data): for each rate band really offered, how many applied, how many took the loan and how many of those defaulted within 12 months. Estimates the acceptance range, the median default probability and rho, with standard errors, and returns inputs ready for rate_sweep, rate_stress and rate_losses. Aggregates identify the acceptance range well but NOT the dispersion of risk, the slope of default against the rate and rho separately, so pd_sigma and pd_sensitivity are REQUIRED assumptions (ask the user; if they have none, call it several times with different values and say the estimates move). The result includes how the median and rho move when those assumptions change. Check fit_ok: when false the model does not reproduce the bands and the estimates must not be used. Assumes the applicants in each band are comparable: if the user priced by risk, rho is not reliable. It is a fit, not a forecast.',
   'Ajusta el modelo de tasas de préstamo a una cartera a partir de AGREGADOS por tramo de tasa (sin datos préstamo a préstamo): para cada tramo realmente ofrecido, cuántos postularon, cuántos tomaron el préstamo y cuántos de ellos cayeron en impago dentro de 12 meses. Estima el rango de aceptación, la probabilidad de impago mediana y rho, con errores estándar, y devuelve datos listos para rate_sweep, rate_stress y rate_losses. Los agregados identifican bien el rango de aceptación pero NO por separado la dispersión del riesgo, la pendiente del impago frente a la tasa y rho, así que pd_sigma y pd_sensitivity son supuestos OBLIGATORIOS (pídeselos al usuario; si no tiene ninguno, llámala varias veces con valores distintos y di que las estimaciones se mueven). El resultado incluye cómo se mueven la mediana y rho cuando cambian esos supuestos. Revisa fit_ok: cuando es false el modelo no reproduce los tramos y las estimaciones no deben usarse. Supone que los solicitantes de cada tramo son comparables: si el usuario fijó precios según el riesgo, rho no es fiable. Es un ajuste, no un pronóstico.'],
  ['At least 4 rate bands with different rates, from the user\'s portfolio', 'Al menos 4 tramos de tasa con tasas distintas, de la cartera del usuario'],
  ['Annual rate of the band, in % (14 for 14%, not 0.14)', 'Tasa anual del tramo, en % (14 para 14%, no 0.14)'],
  ['Applicants offered this rate', 'Solicitantes a los que se les ofreció esta tasa'],
  ['Of them, how many took the loan', 'De ellos, cuántos tomaron el préstamo'],
  ['Of those booked, how many defaulted within 12 months', 'De los que tomaron el préstamo, cuántos cayeron en impago dentro de 12 meses'],
  ['ASSUMED dispersion of default risk across applicants, 0 to 3 (library default {}); aggregates cannot estimate it', 'Dispersión SUPUESTA del riesgo de impago entre solicitantes, de 0 a 3 (por defecto de la biblioteca {1}); los agregados no pueden estimarla'],
  ['ASSUMED rise of default probability per +10 points of rate, as a fraction (library default {}); rho is estimated given it', 'Aumento SUPUESTO de la probabilidad de impago por cada +10 puntos de tasa, como fracción (por defecto de la biblioteca {1}); rho se estima dado este valor'],
  ['The user\'s policy: applicants above this default probability, %, were rejected (default: everyone approved)', 'La política del usuario: se rechazó a los solicitantes por encima de esta probabilidad de impago, % (por defecto: se aprobó a todos)'],
  // etiquetas de los resultados
  ['not given (price only)', 'no indicadas (solo el precio)'],
  ['not given (no profit computed)', 'no indicado (no se calcula la ganancia)'],
  ['not given (no LTV/CAC or payback)', 'no indicado (sin LTV/CAC ni repago)'],
  ['constant: the same churn at every price', 'constante: la misma fuga a cualquier precio'],
  // avisos y notas
  ['Simulation with synthetic customers and the assumptions listed above. It compares scenarios; it does not predict real sales or defaults. Check the assumptions against real customers or portfolio data.',
   'Simulación con clientes sintéticos y los supuestos indicados arriba. Compara escenarios; no predice ventas ni impagos reales. Contrasta los supuestos con clientes reales o con datos de la cartera.'],
  [' A stress test shows how much the answer moves, not what will happen: it changes funding, risk, loss and adverse selection together and does not model sectors, customers\' revenue or defaults that move together.',
   ' Una prueba de estrés muestra cuánto se mueve la respuesta, no lo que va a pasar: cambia juntos el fondeo, el riesgo, la pérdida y la selección adversa, y no modela sectores, los ingresos de los clientes ni impagos que se mueven juntos.'],
  [' A range shows how much the answer moves inside the ranges given, not what will happen. The ranges are drawn independently: assumptions that move together (funding and risk) are not modelled.',
   ' Un rango muestra cuánto se mueve la respuesta dentro de los rangos dados, no lo que va a pasar. Los rangos se sacan de forma independiente: no se modelan los supuestos que se mueven juntos (fondeo y riesgo).'],
  [' Defaults move together through ONE shared shock for ONE period: it is not a path through time. The share of loans defaulting is over the whole term, not 12 months.',
   ' Los impagos se mueven juntos por UN choque compartido en UN período: no es una trayectoria en el tiempo. La parte de préstamos en impago es sobre todo el plazo, no sobre 12 meses.'],
  ['A fit to aggregates, not a forecast: it says the model can describe the bands given, not that it predicts the next ones. The loan amount, term, funding cost, loss given default and cost per loan are not estimated: they remain the user\'s assumptions.',
   'Un ajuste a agregados, no un pronóstico: dice que el modelo puede describir los tramos dados, no que prediga los siguientes. El monto del préstamo, el plazo, el costo de fondeo, la pérdida en caso de impago y el costo por préstamo no se estiman: siguen siendo supuestos del usuario.'],
  ['Profit is the sum of the discounted flows; the cost per loan is paid today. A repeat loan starts at the end of the previous term.', 'La ganancia es la suma de los flujos descontados; el costo por préstamo se paga hoy. Un préstamo repetido empieza al final del plazo anterior.'],
  ['The best price sits at the edge of the range tested: widen min_price/max_price.', 'El mejor precio está en el borde del rango probado: amplía min_price/max_price.'],
  ['unit_cost was not given: the lifetime value counts revenue, not margin. Ask the user for the cost per unit.', 'No se dio unit_cost: el valor de cada cliente cuenta el ingreso, no el margen. Pregúntale al usuario el costo por unidad.'],
  ['No price in this range makes money over the horizon with this churn and acquisition cost.', 'Ningún precio de este rango gana dinero en el horizonte con esta fuga y este costo de adquisición.'],
  ['The best rate sits at the edge of the range tested (or the cap binds): widen min_rate_pct/max_rate_pct.', 'La mejor tasa está en el borde del rango probado (o el tope la limita): amplía min_rate_pct/max_rate_pct.'],
  ['One of the best rates sits at the edge of the range tested: widen min_rate_pct/max_rate_pct.', 'Una de las mejores tasas está en el borde del rango probado: amplía min_rate_pct/max_rate_pct.'],
  ['No rate in the range is profitable under these assumptions.', 'Ninguna tasa del rango es rentable con estos supuestos.'],
  ['No rate in the range is profitable on average under these assumptions.', 'Ninguna tasa del rango es rentable en promedio con estos supuestos.'],
  ['No rate in the range earns money in every scenario: there is no rate that holds up. The least-regret rate is not a recommendation to lend.', 'Ninguna tasa del rango gana dinero en todos los escenarios: no hay una tasa que aguante. La tasa de menor arrepentimiento no es una recomendación de prestar.'],
  ['No rate is profitable in: {}.', 'Ninguna tasa es rentable en: {1}.'],
  ['The scenarios {} are illustrative presets chosen by the tool, not the user\'s: tell the user and ask which conditions they actually fear.', 'Los escenarios {1} son predefinidos ilustrativos elegidos por la herramienta, no del usuario: díselo y pregúntale qué condiciones teme de verdad.'],
  ['Scenario "{}": {} hit the allowed limit of the parameter and was capped.', 'Escenario "{1}": {2} llegó al límite permitido del parámetro y se limitó.'],
  ['Some combinations hit the allowed limit of {} and were capped.', 'Algunas combinaciones llegaron al límite permitido de {1} y se limitaron.'],
  ['The ranges are the user\'s: P10 and P90 are percentiles of the combinations drawn, not of real outcomes. If the user gave no ranges of their own, do not invent them.', 'Los rangos son del usuario: P10 y P90 son percentiles de las combinaciones sacadas, no de resultados reales. Si el usuario no dio rangos propios, no los inventes.'],
  ['The tail changes the choice: the rate that is best on average is not the one that holds up best in a bad year.', 'La cola cambia la elección: la tasa que es mejor en promedio no es la que mejor aguanta en un mal año.'],
  ['default_correlation is an assumption: a snapshot of a portfolio does not measure it. Show how the answer moves with a few values.', 'default_correlation es un supuesto: una foto de la cartera no lo mide. Muestra cómo se mueve la respuesta con unos cuantos valores.'],
  ['The model does NOT reproduce these bands (deviance well above its degrees of freedom): do not use the estimates.', 'El modelo NO reproduce estos tramos (la desviación está muy por encima de sus grados de libertad): no uses las estimaciones.'],
  ['{} is poorly identified by these data (standard error as large as half its value, or not computable).', '{1} está mal identificado con estos datos (el error estándar llega a la mitad de su valor, o no se puede calcular).'],
  ['Aggregates do not separate the dispersion of risk, the slope of default against the rate and rho: the estimates depend on pd_sigma and pd_sensitivity (see sensitivity_to_assumptions). It assumes the applicants in each band are comparable; if rates followed risk, rho is not reliable.',
   'Los agregados no separan la dispersión del riesgo, la pendiente del impago frente a la tasa y rho: las estimaciones dependen de pd_sigma y pd_sensitivity (mira sensitivity_to_assumptions). Se supone que los solicitantes de cada tramo son comparables; si las tasas siguieron al riesgo, rho no es fiable.'],
  ['The rates look like fractions (0.14): rate_pct is in % (14 for 14%)', 'Las tasas parecen fracciones (0.14): rate_pct va en % (14 para 14%)'],
  // errores de uso
  ['Missing required input "{}". It is a user assumption: ask the user for it instead of guessing.', 'Falta el dato obligatorio "{1}". Es un supuesto del usuario: pídeselo en lugar de adivinar.'],
  ['Missing required input "bands": the user\'s portfolio by rate band. Ask the user for it instead of guessing.', 'Falta el dato obligatorio "bands": la cartera del usuario por tramo de tasa. Pídesela al usuario en lugar de adivinar.'],
  ['"{}" must be a number, got {}', '"{1}" debe ser un número, recibí {2}'],
  ['"{}" must be an integer', '"{1}" debe ser un número entero'],
  ['"wtp_max" must be greater than "wtp_min"', '"wtp_max" debe ser mayor que "wtp_min"'],
  ['"max_price" must be greater than "min_price"', '"max_price" debe ser mayor que "min_price"'],
  ['"max_rate_pct" must be greater than "min_rate_pct"', '"max_rate_pct" debe ser mayor que "min_rate_pct"'],
  ['"rmax_max_pct" must be greater than "rmax_min_pct"', '"rmax_max_pct" debe ser mayor que "rmax_min_pct"'],
  ['"features_offered" must be a list of strings', '"features_offered" debe ser una lista de textos'],
  ['"sample" and "ranges" go together: the number of combinations and the user\'s ranges. Ask the user for the ranges instead of guessing.', '"sample" y "ranges" van juntos: la cantidad de combinaciones y los rangos del usuario. Pídele los rangos al usuario en lugar de adivinar.'],
  ['"sample" and "ranges" replace "presets" and "scenarios": use one or the other', '"sample" y "ranges" reemplazan a "presets" y "scenarios": usa una cosa o la otra'],
  ['"{}" must be an object with one of add, mul, set', '"{1}" debe ser un objeto con uno de add, mul, set'],
  ['"{}": unknown key "{}" (use add, mul or set)', '"{1}": clave desconocida "{2}" (usa add, mul o set)'],
  ['"{}.{}" must be a number', '"{1}.{2}" debe ser un número'],
  ['"scenarios" must be a list', '"scenarios" debe ser una lista'],
  ['"presets" must be a list of names', '"presets" debe ser una lista de nombres'],
  ['scenario "{}" changes nothing', 'el escenario "{1}" no cambia nada'],
  ['band {} must be an object', 'el tramo {1} debe ser un objeto'],
  ['Too heavy: {} rates x {} portfolios x {} applicants. Use a larger step_pct, fewer sim_runs or fewer agents.', 'Demasiado pesado: {1} tasas x {2} carteras x {3} solicitantes. Usa un step_pct mayor, menos sim_runs o menos agents.'],
  ['Too heavy: {} rates x {} combinations x {} applicants x {} runs. Use a larger step_pct, fewer combinations, agents or runs.', 'Demasiado pesado: {1} tasas x {2} combinaciones x {3} solicitantes x {4} corridas. Usa un step_pct mayor, menos combinaciones, agents o runs.'],
  ['"ranges" must be an object with at least one range, e.g. {"funding_cost_pct": [8, 14]}. They are the user\'s: ask for them instead of guessing.', '"ranges" debe ser un objeto con al menos un rango, por ejemplo {"funding_cost_pct": [8, 14]}. Son del usuario: pídelos en lugar de adivinar.'],
  ['unknown range "{}". Use: {}', 'rango desconocido "{1}". Usa: {2}'],
  ['"ranges.{}" must be [low, high], two numbers', '"ranges.{1}" debe ser [bajo, alto], dos números'],
  ['"ranges.{}": low is above high', '"ranges.{1}": bajo es mayor que alto'],
  ['"{}" needs "churn_monthly": the lifetime value starts from the monthly churn rate. Ask the user for it', '"{1}" necesita "churn_monthly": el valor de cada cliente parte de la fuga mensual. Pídesela al usuario'],
  ['"churn_slope" and "churn_ref_price" go together: the slope is measured from the price at which "churn_monthly" was observed', '"churn_slope" y "churn_ref_price" van juntos: la pendiente se mide desde el precio al que se observó "churn_monthly"'],
  ['"cycles", "opex_repeat" and "repeat_discount_pct" need "repeat_prob" above 0: repeat business starts from the share of borrowers who come back. Ask the user for it', '"cycles", "opex_repeat" y "repeat_discount_pct" necesitan "repeat_prob" mayor que 0: el negocio repetido parte de la parte de prestatarios que vuelven. Pídesela al usuario'],
  ['"{}" out of range: {} (allowed >= {} and <= {})', '"{1}" fuera de rango: {2} (permitido >= {3} y <= {4})'],
  ['"{}" out of range: {} (allowed > {} and <= {})', '"{1}" fuera de rango: {2} (permitido > {3} y <= {4})'],
  ['"{}" out of range: {} (allowed >= {})', '"{1}" fuera de rango: {2} (permitido >= {3})'],
  ['"{}" out of range: {} (allowed > {})', '"{1}" fuera de rango: {2} (permitido > {3})'],
  ['each scenario needs a name', 'cada escenario necesita un nombre'],
  ['Give at least one scenario', 'Da al menos un escenario'],
  ['{} apply to rate_sweep and rate_stress, not to {}: its simulated defaults use the schedule to maturity, without discounting, early repayment or repeat business.', '{1} se aplican a rate_sweep y rate_stress, no a {2}: sus impagos simulados usan el calendario hasta el vencimiento, sin descuento, sin pago anticipado y sin negocio repetido.'],
  ['{} apply to rate_sweep and rate_stress, not to {}: the calibration does not use them.', '{1} se aplican a rate_sweep y rate_stress, no a {2}: la calibración no los usa.'],
  ['Unknown tool: {}', 'Herramienta desconocida: {1}'],
  ['Method not found: {}', 'Método no encontrado: {1}'],
  ['Internal error: {}', 'Error interno: {1}'],
  ['Parse error', 'Error de lectura del mensaje']
];

const esc = s => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
const STATIC = PAIRS.filter(([en]) => !en.includes('{}')).sort((a, b) => b[0].length - a[0].length);
const PATTERNS = PAIRS.filter(([en]) => en.includes('{}')).map(([en, es]) => [new RegExp('^' + esc(en).replace(/\\\{\\\}|\{\}/g, '(.*?)') + '$', 's'), es]);

// Una cadena: o encaja entera con una frase conocida, o contiene frases estaticas (el aviso final suele ir pegado a otro).
function translate(text) {
  for (const [en, es] of STATIC) if (text === en) return es;
  for (const [re, es] of PATTERNS) {
    const m = re.exec(text);
    if (m) return es.replace(/\{(\d)\}/g, (_, i) => m[i]);
  }
  let out = text;
  for (const [en, es] of STATIC) if (out.includes(en)) out = out.split(en).join(es);
  return out;
}

const active = () => lang.fromEnv(process.env) === 'es';

// Recorre un objeto de resultado o de esquema y traduce solo las cadenas; las claves no cambian.
function localize(value) {
  if (!active()) return value;
  const walk = v => {
    if (typeof v === 'string') return translate(v);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'enum' || k === 'type' ? x : walk(x)]));
    return v;
  };
  return walk(value);
}

module.exports = { localize, translate, PAIRS };
