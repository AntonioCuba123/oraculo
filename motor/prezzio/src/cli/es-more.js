// Mas resultados en castellano: impact, check, learn, consejos (stderr), errores de uso y el barrido de tasas de prezzio-credit.
// Mismo contrato que es-results.js: [regex, reemplazo] sobre una linea; gana la primera que encaja.
const { fit } = require('./es-results');

const x = (re, es) => [re, es];

const IMPACT = [
  x(/^Feature impact at (\$[\d.]+) \((\d+) runs of (.*) agents on the same customers\)$/, 'Impacto de funcionalidades a $1 ($2 repeticiones de $3 clientes simulados sobre los mismos clientes)'),
  x(/^Baseline: (.*) → PMF (.*)$/, (m, f, p) => `Punto de partida: ${f === 'no features' ? 'sin funcionalidades' : f} → PMF ${p}`),
  [/^  Feature(\s*)  Change  Buyers \(pts\)  95% interval(\s*)  Revenue\/customer$/, (m, a, b) => `  ${'Función'.padEnd(7 + a.length)}  ${'Cambio'.padEnd(6)}  ${'Compr. (pts)'.padStart(12)}  ${'intervalo 95%'.padEnd(12 + b.length)}  Ingreso/cliente`],
  [/^(  .*?  )(add {3}|remove)(  +[+-]?[\d.]+  )(.*)$/, (m, a, act, c, rest) => `${a}${act.startsWith('add') ? 'añadir' : 'quitar'}${c}${rest.replace(' to ', ' a ')}`],
  x(/^Biggest gain: add (.*) \((.*) points of buyers, PMF (.*)\)\.$/, 'Mayor ganancia: añade $1 ($2 puntos de compradores, PMF $3).'),
  x(/^No missing feature adds buyers with confidence\.$/, 'Ninguna funcionalidad que falte suma compradores con confianza.'),
  x(/^Each feature is changed alone, on the same simulated customers; the effects of several changes do not simply add up\.$/, 'Cada funcionalidad se cambia sola, sobre los mismos clientes simulados; los efectos de varios cambios no se suman sin más.'),
  x(/^No feature stands out from the noise: raise --runs or --agents, or the features do not matter to these customers\.$/, 'Ninguna funcionalidad se distingue del ruido: sube --runs o --agents, o las funcionalidades no le importan a estos clientes.')
];

const CHECK = [
  x(/^Check at (\$[\d.]+): (\d+) of (\d+) bought \((.*)%, 95% interval (.*)–(.*)\)$/, 'Verificación a $1: compraron $2 de $3 ($4%, intervalo al 95% de $5 a $6)'),
  x(/^Simulated: (.*) on average; (\d+) cohorts of (\d+) people range (.*)–(.*) \(P10–P90\) · (.*)$/, 'Simulado: $1 en promedio; $2 grupos de $3 personas van de $4 a $5 (P10–P90) · $6'),
  x(/^✔ Consistent: your real conversion falls inside what the simulation produces \(percentile (.*)\)\.$/, '✔ Coherente: tu conversión real cae dentro de lo que produce la simulación (percentil $1).'),
  x(/^\s+This does not prove the model is right, only that your WTP assumption does not contradict what you saw\.$/, '  Esto no prueba que el modelo acierte, solo que tu supuesto de WTP no contradice lo que viste.'),
  [/^(✘ Mismatch|≈ Borderline): your real conversion is (below|above) almost every simulated cohort \(percentile (.*), p (.*)\)\.$/, (m, v, d, pc, p) => `${v === '✘ Mismatch' ? '✘ No coincide' : '≈ En el límite'}: tu conversión real está ${d === 'below' ? 'por debajo de' : 'por encima de'} casi todos los grupos simulados (percentil ${pc}, p ${p}).`],
  x(/^\s+To reproduce it, the willingness to pay would have to be about (.*)× your assumption \(plausible (.*)–(.*)×\)\.$/, '  Para reproducirla, lo que pagan tus clientes tendría que ser cerca de $1× tu supuesto (plausible de $2 a $3×).'),
  x(/^\s+For example --wtp (.*) instead of (.*)\.$/, '  Por ejemplo --wtp $1 en lugar de $2.'),
  x(/^\s+It can also be the audience \(not all were real prospects\), trust or timing, or features\.$/, '  También puede ser la audiencia (no todos eran clientes reales), la confianza, el momento o las funcionalidades.'),
  x(/^\s+No WTP scale reproduces (.*): at (.*) the data only gives a (ceiling|floor) \(the interval edge needs (.*)–(.*)× your WTP\)\.$/, (m, r, e, k, a, b) => `  Ninguna escala de WTP reproduce ${r}: con ${e} los datos solo dan un ${k === 'ceiling' ? 'techo' : 'piso'} (el borde del intervalo necesita de ${a} a ${b}× tu WTP).`),
  x(/^What to verify with real people: the WTP range \(how much they would pay\) and who actually saw the offer\.$/, 'Qué verificar con personas reales: el rango de WTP (cuánto pagarían) y quién vio realmente la oferta.'),
  x(/^⚠ With fewer than 30 people the observed rate is very uncertain: treat the verdict as a hint\.$/, '⚠ Con menos de 30 personas la tasa observada es muy incierta: toma el veredicto como una pista.')
];

const LEARN = [
  x(/^Learning the WTP scale from (\d+) observations?: (.*)$/, (m, n, rest) => `Aprendiendo la escala de WTP con ${n} ${n === '1' ? 'observación' : 'observaciones'}: ${rest}`),
  x(/^Prior:\s+WTP (.*) \(95% range (.*); --prior-sd (.*)\)$/, 'A priori:     WTP $1 (rango al 95% de $2; --prior-sd $3)'),
  x(/^Posterior: WTP (.*) \(95% credible interval (.*)\)$/, 'A posteriori: WTP $1 (intervalo creíble al 95% de $2)'),
  x(/^\s+your WTP range (.*) becomes about (.*) \(95%: (.*)\)$/, (m, a, b, c) => `  tu rango de WTP ${a} pasa a ser cerca de ${b} (95%: ${c.replace(' to ', ' a ')})`),
  x(/^Fit \(what the model, after learning, says about each real result\):$/, 'Ajuste (lo que dice el modelo, ya aprendido, de cada resultado real):'),
  [/^(\s+\$[\d.]+): observed (.*) · model (.*)  (✘ does not fit|✔ consistent)$/, (m, p, o, md, v) => `${p}: observado ${o} · modelo ${md}  ${v.startsWith('✘') ? '✘ no encaja' : '✔ coherente'}`],
  x(/^Prediction \((.*) per potential customer, 95% credible interval\):$/, (m, k) => `Predicción (${{ profit: 'ganancia', revenue: 'ingreso' }[k] || k} por cliente potencial, intervalo creíble al 95%):`),
  x(/^Best tested price by expected (.*): (.*) \(it is the best one in (\d+)% of the posterior\)\. Only the tested prices are known\.$/, (m, k, p, n) => `Mejor precio probado según la ${{ profit: 'ganancia', revenue: 'ingreso' }[k] || k} esperada: ${p} (es el mejor en el ${n}% de la distribución a posteriori). Solo se conocen los precios probados.`),
  x(/^Add a price range to predict other prices: prezzio learn MIN MAX --observed "\.\.\."$/, 'Añade un rango de precios para predecir otros precios: prezzio learn MÍN MÁX --observed "..."'),
  x(/^This learns one number \(how far WTP is from your assumption\) and keeps the rest of your market as written\.$/, 'Esto aprende un solo número (qué tan lejos está el WTP de tu supuesto) y deja el resto de tu mercado como lo escribiste.')
];

// Lo que cuesta ver en la pantalla sin explicacion: los consejos (stderr) y los errores de uso
const TIPS = [
  x(/^Tip: the WTP range is the built-in default \(\$30–\$80\), not your market\. Set --wtp MIN,MAX or --wtp-file before trusting the numbers, then verify with real customers\.$/, 'Consejo: el rango de WTP es el que viene por defecto ($30–$80), no tu mercado. Define --wtp MÍN,MÁX o --wtp-file antes de fiarte de los números y luego verifica con clientes reales.'),
  x(/^Tip: the result depends mostly on the WTP you assumed\. Test other ranges with `prezzio sweep MIN MAX --wtp-grid "a,b;c,d"` and verify with real customers \(`prezzio check`\)\.$/, 'Consejo: el resultado depende sobre todo del WTP que supusiste. Prueba otros rangos con `prezzio sweep MÍN MÁX --wtp-grid "a,b;c,d"` y verifica con clientes reales (`prezzio check`).'),
  x(/^Tip: this market comes from survey answers; after a real run, `prezzio check <price> --buyers N --total M` tells you whether people behaved like the survey said\.$/, 'Consejo: este mercado sale de respuestas de encuesta; tras una venta real, `prezzio check <precio> --buyers N --total M` te dice si la gente se comportó como dijo la encuesta.')
];

const ERRORS = [
  x(/^Run '(.*)' for the options\.$/, 'Ejecuta \'$1\' para ver las opciones.'),
  x(/^Did you mean (.*)\?$/, '¿Quisiste decir $1?'),
  x(/^Unknown option: (.*)$/, 'Opción desconocida: $1'),
  x(/^Unknown command: (.*)$/, 'Comando desconocido: $1'),
  x(/^Give a price or a command\.$/, 'Indica un precio o un comando.'),
  x(/^For example: prezzio 49 --wtp 30,80   or   prezzio sweep 20 100   or   prezzio practice$/, 'Por ejemplo: prezzio 49 --wtp 30,80   o   prezzio sweep 20 100   o   prezzio practice'),
  x(/^The price must be a number greater than 0 \(got "(.*)"\)$/, 'El precio debe ser un número mayor que 0 (recibí "$1")'),
  x(/^The price must be a number greater than 0$/, 'El precio debe ser un número mayor que 0'),
  x(/^The tolerance must be a number greater than 0$/, 'La tolerancia debe ser un número mayor que 0'),
  x(/^Write it as a plain number, for example 49 or 49\.50$/, 'Escríbelo como un número simple, por ejemplo 49 o 49.50'),
  x(/^Write the value after a space: (.*)$/, 'Escribe el valor después de un espacio: $1'),
  x(/^sweep needs <min> and <max>$/, 'sweep necesita <mín> y <máx>'),
  x(/^<max> must be greater than <min>$/, '<máx> debe ser mayor que <mín>'),
  x(/^(\S+) needs a value$/, '$1 necesita un valor'),
  x(/^(\S+) must be a number$/, '$1 debe ser un número'),
  x(/^(\S+) must be (an integer |a number )(greater than or equal to|greater than) (.*)$/, (m, o, k, g, v) => `${o} debe ser ${k === 'an integer ' ? 'un número entero' : 'un número'} ${g === 'greater than' ? 'mayor que' : 'mayor o igual que'} ${v}`),
  x(/^Missing value for --lang$/, 'Falta el valor de --lang'),
  x(/^--lang must be es or en \(got "(.*)"\)$/, '--lang debe ser es o en (recibí "$1")'),
  x(/^practice: the lesson must be a number from 1 to (\d+) \(see prezzio practice\)$/, 'practice: la lección debe ser un número de 1 a $1 (mira prezzio practice)'),
  x(/^practice takes at most one lesson number \(e\.g\. prezzio practice 2\)$/, 'practice acepta como máximo un número de lección (por ejemplo prezzio practice 2)'),
  x(/^practice is a guided tour for people: it has no --format$/, 'practice es una guía para personas: no tiene --format')
];

// prezzio-credit: la curva de tasas
const CREDIT = [
  [/^\s+rate\s+take-up\s+avg PD\s+interest.*$/, l => fit(l, [['rate', 'tasa'], ['take-up', 'acepta.'], ['avg PD', 'PD med'], ['interest', 'interés'], ['funding', 'fondeo'], ['loss', 'pérdida'], ['opex', 'opex'], ['profit/applicant', 'ganancia/solic.']])],
  x(/^Best rate by profit: (.*) -> (.*) per applicant, take-up (.*), avg PD of booked loans (.*?)(?:, (.*) loans per borrower)?$/, (m, r, g, a, p, l) => `Mejor tasa por ganancia: ${r} -> ${g} por solicitante, aceptación ${a}, PD promedio de los préstamos otorgados ${p}${l ? `, ${l} préstamos por prestatario` : ''}`),
  x(/^Assumptions, not measurements: tolerance to the rate, risk and the PD-vs-rate slope are inputs\. Calibrate with your real portfolio\.$/, 'Supuestos, no mediciones: la tolerancia a la tasa, el riesgo y la pendiente de PD frente a la tasa son entradas. Calibra con tu cartera real.')
];

module.exports = { IMPACT, CHECK, LEARN, TIPS, ERRORS, CREDIT };
