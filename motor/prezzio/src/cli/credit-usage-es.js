// La ayuda de `prezzio-credit --help` en castellano. Mismas opciones que la de credit-cli.js: test/cli-help.test.js lo revisa.
const { DEFAULTS } = require('../credit');

const USAGE = `Uso: prezzio-credit <mín> <máx> [opciones]      tasas en % anual, por ejemplo prezzio-credit 15 70
     prezzio-credit stress <mín> <máx> [opciones]   lo mismo con supuestos peores: ¿qué tasa aguanta?
     prezzio-credit losses <mín> <máx> [opciones]   impagos simulados: ¿cuánto puede variar tu ganancia si los clientes dejan de pagar a la vez?
     prezzio-credit calibrate <archivo.csv> [opciones] ajusta el modelo a tu cartera real (rango de tasas aceptadas, riesgo típico y rho)
Los valores por defecto son SUPUESTOS: cámbialos por los de tu cartera.

EL PRÉSTAMO
  --amount N            monto prestado (por defecto ${DEFAULTS.amount})
  --term N              plazo en meses (por defecto ${DEFAULTS.termMonths})
  --funding N           lo que te cuesta al año el dinero que prestas, % (por defecto ${DEFAULTS.fundingCost * 100})
  --opex N              costo de otorgar cada préstamo (por defecto ${DEFAULTS.opexPerLoan})
  --lgd N               parte del saldo que pierdes cuando un cliente no paga, de 0 a 1 (por defecto ${DEFAULTS.lgd})

LOS SOLICITANTES
  --rmax MÍN,MÁX        tasas anuales (%) que aceptarían tus solicitantes (por defecto ${DEFAULTS.rmaxRange.map(x => x * 100)})
  --pd N                probabilidad típica de impago a 12 meses, % (la mediana; por defecto ${DEFAULTS.pdMedian * 100})
  --pd-sigma N          qué tan distinto es el riesgo entre solicitantes (por defecto ${DEFAULTS.pdSigma})
  --rho N               0-1: los más riesgosos aceptan tasas más altas (selección adversa; por defecto ${DEFAULTS.rho})
  --pd-sensitivity N    cuánto sube el riesgo de impago, en proporción, por cada +10 puntos de tasa (por defecto ${DEFAULTS.pdSensitivity})

POLÍTICA DE CRÉDITO
  --max-pd N            tu política: rechaza a quien tenga un riesgo de impago mayor a este % (por defecto: aprueba a todos)
  --cap N               tasa máxima legal, % (la prueba se detiene ahí)

CLIENTES QUE VUELVEN (prezzio-credit y stress; apagado por defecto)
  --repeat-prob N       0-1: parte de quienes terminan de pagar sin atrasarse y vuelven a pedir prestado (por defecto 0 = apagado)
  --cycles N            préstamos que se cuentan por cliente, el primero incluido (por defecto 1; requiere --repeat-prob)
  --opex-repeat N       costo de otorgar un préstamo repetido (por defecto: el mismo que --opex)
  --repeat-discount N   puntos de tasa anual que le rebajas al préstamo repetido, % (por defecto 0)

EN EL TIEMPO (prezzio-credit y stress; apagado por defecto; en % anual, como --funding)
  --discount N          tasa anual para traer a hoy los intereses, el costo del dinero y las pérdidas de cada mes, % (por defecto 0 = sin descontar)
  --prepay N            probabilidad anual de que un cliente al día pague todo antes de tiempo, % (por defecto 0 = nunca)

ESTRÉS (prezzio-credit stress)
  --sample N --range R  en vez de escenarios: saca N combinaciones (1-500) de TUS rangos y muestra P10, mediana y P90 de la ganancia de cada tasa
                        R = funding=8:14,pd=3:9,rmax_add=-10:10 (en %; también lgd, rho, pd-sensitivity, opex, repeat-prob; sin valores por defecto)
  --scenarios A,B       escenarios ya armados: adverse, severe (por defecto si no pones --scenario)
  --scenario NOMBRE:CAMBIOS  el tuyo, puedes repetirlo: funding=+3 (puntos), pd=x2 (veces), lgd=+0.15, rho=+0.2; sin signo = fija el valor
                        también: rmax=-10 o rmax=x0.8 (mueve los dos extremos de --rmax; sin valor fijo), pd-sensitivity=x2,
                        opex=+500, repeat-prob=-0.2 (requiere --repeat-prob y --cycles)

PÉRDIDAS (prezzio-credit losses)
  --default-corr N      0-0.99: cuánto se juntan los impagos por un golpe común, como una crisis (por defecto 0 = cada uno por su lado)
  --sim-runs N          carteras simuladas (por defecto 300, máximo 2000)

CALIBRACIÓN (prezzio-credit calibrate ARCHIVO.csv)
  ARCHIVO.csv           una fila por cada tramo de tasa que de verdad ofreciste: tasa (%), solicitantes, otorgados, impagos (a 12 meses)
  --pd-sigma N          SUPUESTO de qué tan distinto es el riesgo entre clientes (por defecto ${DEFAULTS.pdSigma}); los totales no permiten estimarlo
  --pd-sensitivity N    SUPUESTO de cuánto sube el riesgo por +10 puntos de tasa (por defecto ${DEFAULTS.pdSensitivity}); rho se estima a partir de él
  --max-pd N            tu política: se rechaza a quien tenga un riesgo de impago mayor a este % (por defecto: aprueba a todos)

CORRIDA Y RESULTADOS
  --step N              cada cuántos puntos porcentuales se prueba una tasa (por defecto 1)
  --market-size N       solicitantes por periodo: suma la ganancia total
  --agents N            solicitantes por grupo simulado (por defecto ${DEFAULTS.numAgents})
  --runs N              grupos independientes que se promedian (por defecto 20)
  --seed N              semilla: con el mismo número sale el mismo resultado
  --format table|json   formato del resultado (por defecto table)
  --json                igual que --format json
  --per-run             barrido con --json: agrega la utilidad de cada corrida en cada tasa (perRun), para calcular probabilidades entre corridas
  -q, --quiet           se acepta para usarlo en un script junto con prezzio; prezzio-credit no muestra tips
  --lang es|en          idioma de esta ayuda (por defecto, el de tu sistema; también PREZZIO_LANG=es)

  --no-color            texto simple, sin verde (también: NO_COLOR=1; ya sale simple al guardarlo en un archivo o con --format json)
  --version             muestra la versión y termina

Guía (en inglés): https://github.com/AntonioCuba123/prezzio/blob/main/docs/credit.md`;

module.exports = { USAGE };
