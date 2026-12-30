// Ayuda de la linea de comandos: oraculo --help y oraculo <comando> --help.
// La lista de opciones de cada comando sale de COMANDOS; aqui solo van los textos.

const COMANDOS = {
  verificar: ['Comprueba que funciona en tu computadora', 'oraculo verificar'],
  precio: ['Busca el precio que da mas utilidad', 'oraculo precio --preset desayunos.json'],
  tasa: ['Busca la tasa de un credito que da mas utilidad', 'oraculo tasa --min 10 --max 90 --funding 11 --lgd 0.6 --rmax 20,80 --pd 8'],
  aprender: ['Corrige lo que pagarian con resultados reales', 'oraculo aprender --preset desayunos.json --observado "29:9/40"'],
  planes: ['Compara varios planes a la vez', 'oraculo planes --planes casos/planes-turnito.csv --market-size 800'],
  experimento: ['Separa lo que sabes de lo que supones y aplica tu regla', 'oraculo experimento --tarjeta casos/experimento-granola.json'],
  entrevistar: ['Pregunta a clientes de IA por que no comprarian (usa internet y tu cuenta de Claude)', 'oraculo entrevistar --producto "granola artesanal de 250 g" --precio 19 --cliente "oficinista en Lima"']
};

const OPCIONES = {
  min: 'precio o tasa (%) mas bajo a probar',
  max: 'precio o tasa (%) mas alto a probar',
  wtp: 'MIN,MAX  lo que crees que pagarian (supuesto)',
  cost: 'costo de vender una unidad',
  'wtp-file': 'ARCHIVO  respuestas reales, en lugar de --wtp',
  'wtp-col': 'columna de --wtp-file con los montos',
  survey: 'gabor-granger o van-westendorp: tipo de encuesta de --wtp-file',
  'fixed-cost': 'gasto fijo al mes',
  'market-size': 'clientes posibles al mes',
  churn: 'parte de los clientes que se va cada mes, de 0 a 1',
  horizon: 'meses que cuentas por cliente (con --churn; por defecto 12)',
  cac: 'costo de conseguir un comprador (con --churn)',
  competencia: 'ZONA o PAIS  precios de la competencia (usa internet y tu clave de CLIMARKET)',
  'competencia-producto': 'nombre del producto a buscar',
  'competencia-nombre-exacto': 'no traducir ni ampliar el nombre buscado',
  funding: 'lo que te cuesta al ano el dinero que prestas, %',
  lgd: 'parte que pierdes si no te pagan, de 0 a 1',
  rmax: 'MIN,MAX  tasas anuales (%) que aceptarian',
  pd: 'probabilidad de no pago a 12 meses, %',
  amount: 'monto de cada prestamo',
  term: 'plazo en meses',
  opex: 'costo de otorgar cada prestamo',
  rho: '0 a 1: los mas riesgosos aceptan tasas mas altas',
  'pd-sigma': 'que tan distinto es el riesgo entre solicitantes',
  'pd-sensitivity': 'cuanto sube el riesgo por cada +10 puntos de tasa',
  runs: 'numero de replicas de la simulacion',
  seed: 'semilla: la misma semilla repite el mismo resultado',
  finko: 'auto, vivo o local: de donde salen los datos del pais',
  'finko-data': 'carpeta con los datos del pais',
  climarket: 'auto, vivo o snapshot: de donde salen los precios de referencia',
  bsi: 'ARCHIVO  precios de referencia guardados',
  'guardar-snapshot': 'guarda los precios de referencia descargados',
  sensibilidad: 'mueve cada supuesto y muestra cuanto cambia el resultado',
  delta: 'cuanto mover los supuestos, en % (por defecto 10)',
  cruce: 'A,B  mueve dos supuestos a la vez',
  escenarios: 'mueve todos los supuestos a favor y en contra',
  umbral: 'tu meta: utilidad-positiva o utilidad-minima=N (por cliente)',
  preset: 'ARCHIVO  supuestos guardados en un JSON',
  actual: 'tu precio o tasa de hoy, para compararlo',
  grafico: 'agrega graficos (en precio, tasa y planes, primero un resumen)',
  detalle: 'con --grafico: reporte completo y todos los graficos',
  'colchon-min': 'colchon minimo sobre el equilibrio que exiges, % (con --grafico)',
  'recuperar-en': 'meses en que quieres recuperar la caja (con --grafico)',
  'perdida-max': 'clientes que aceptas perder al cambiar de precio, % (con --grafico)',
  observado: '"PRECIO:COMPRARON/TOTAL,..."  resultados reales',
  cotizaciones: 'ARCHIVO  cotizaciones ganadas y perdidas',
  'prior-sd': 'cuanto dudas de tu supuesto (mayor = pesan mas los datos)',
  step: 'separacion entre los precios que se muestran',
  planes: 'ARCHIVO  CSV con plan, precio, costo, valor_min y valor_max',
  tarjeta: 'ARCHIVO  tarjeta de experimento en JSON',
  voz: 'el oraculo dice el resumen en voz alta',
  producto: '"texto"  que vendes (se envia a la API de Claude)',
  precio: 'a cuanto lo ofreces',
  cliente: '"texto"  quien crees que te compra',
  n: 'cuantas entrevistas, de 5 a 100 (por defecto 30)',
  moneda: 'simbolo delante del precio (por defecto S/)',
  modelo: 'modelo de Claude (por defecto claude-haiku-5-5)'
};

// Portada: solo en 'oraculo' sin comando y en 'oraculo --help', para no empujar resultados fuera de la pantalla
const PORTADA = String.raw`
  .     *        .      *       .   *
  ___  ___    _   ___ _   _ _    ___
 / _ \| _ \  /_\ / __| | | | |  / _ \
| (_) |   / / _ \ (__| |_| | |_| (_) |
 \___/|_|_\/_/ \_\___|\___/|____\___/
  *       .                   .       *
            .-"""""""-.
          .'           '.
         /               \
        |    _       _    |
        |   (o)     (o)   |
         \       ^       /
          '.   '---'   .'
    .-.  .-'._________.'-.  .-.
   (  '-'  / .-------. \  '-'  )
    '--.  / /    ?    \ \  .--'
   .-.  \( (     %     ) )/  .-.
  (   \__\ \           / /__/   )
   '.____.' '---------' '.____.'
           _/_________\_
          (_____________)

 Separa lo que sabes de lo que supones.`;

// Columna derecha de la portada (40 columnas como maximo, para que el total quepa en 80)
const SOBRE = `
QUE ES
Prueba tu precio en la computadora
antes de probarlo con clientes. Ej:
haces granola que te cuesta S/ 8.
A cuanto la vendes?

EL CICLO (caso inventado)
1. Clasifica  costo S/ 8: es dato
              "pagan 12 a 30": supuesto
2. Prioriza   lo que pagan pesa mas
3. Prueba     sigo si 28 de 60 pagan
              S/ 19
4. Mide       pagaron 24
5. Actualiza  aun no compro el horno

PRUEBALO
Que precio me conviene?
 oraculo precio --preset desayunos.json
Se cumple mi regla?
 oraculo experimento --help

OJO
Calcula con tus supuestos: no decide
por ti ni predice el mercado.`;

// Dos columnas si la terminal tiene 80 o mas; si es angosta, el texto va debajo del dibujo
const ANCHO_IZQUIERDA = 40;
function portada(columnas = process.stdout.columns || 80) {
  const izq = PORTADA.slice(1).split('\n');
  const der = SOBRE.slice(1).split('\n');
  if (columnas < 80) return [...izq, '', ...der].join('\n');
  return Array.from({ length: Math.max(izq.length, der.length) }, (_, i) =>
    ((izq[i] || '').padEnd(ANCHO_IZQUIERDA) + (der[i] || '')).trimEnd()).join('\n');
}

const pedida = (argv) => argv.length === 0 || argv[0] === 'ayuda' || argv[0] === 'help' || argv.includes('--help') || argv.includes('-h');

function general() {
  return [portada(), '', 'ORACULO: simula tu precio o tu credito antes de probarlo en el mercado.', '',
    'Uso: oraculo <comando> [opciones]   (desde la carpeta: node oraculo.js <comando>)', '', 'Comandos:',
    ...Object.entries(COMANDOS).flatMap(([c, [que, ejemplo]]) => [`  ${c.padEnd(12)} ${que}`, `${' '.repeat(15)}${ejemplo}`]),
    '', 'Opciones de un comando: oraculo <comando> --help', 'Mas detalle: README.md y TARJETA.md'].join('\n');
}

// comandos: el COMANDOS de motor/oraculo.js
function construir(argv, comandos) {
  const cmd = argv.find((a) => a !== 'ayuda' && a !== 'help' && !a.startsWith('-'));
  if (cmd === undefined) return general();
  if (!COMANDOS[cmd]) throw new Error(`Comando desconocido: ${cmd}. Comandos: ${Object.keys(COMANDOS).join(', ')}.`);
  const [que, ejemplo] = COMANDOS[cmd];
  const opciones = comandos[cmd] ? comandos[cmd].opciones : [];
  return [`oraculo ${cmd}: ${que}.`, '', `Ejemplo: ${ejemplo}`, '',
    ...(opciones.length ? ['Opciones:', ...opciones.map((o) => `  --${o.padEnd(26)} ${OPCIONES[o]}`)] : ['No tiene opciones.'])].join('\n');
}

module.exports = { pedida, construir, COMANDOS, OPCIONES };
