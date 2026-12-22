// Los textos de las lecciones de `prezzio practice` en castellano. Los comandos (cmd, tryIt[].cmd) son los de lessons.js:
// aqui solo cambia lo que se lee. tryIt[i] explica la variacion i de lessons.js. test/practice.test.js comprueba que cada afirmacion sigue siendo cierta.
const TEXTS = [
  {
    title: 'Un precio: ¿quién compraría?',
    goal: 'Ver qué hace la simulación con un solo precio y qué te pide a ti.',
    read: [
      '--wtp 3,8 es TU supuesto: tus clientes pagarían entre $3 y $8. Aquí no hay nada medido.',
      'El Puntaje PMF es la parte de los clientes simulados que compraría a este precio.',
      'Los "quizá" son clientes cerca de su límite: están dentro de su tolerancia respecto al precio.',
      '--seed 1 fija el azar, así que tú y cualquiera con quien compartas el comando obtienen los mismos números.'
    ],
    tryIt: ['un precio por encima del tope del rango: casi nadie compra', 'un precio en el piso del rango: todos compran'],
    trap: 'Sin --wtp el rango que viene por defecto es $30-$80. No es tu mercado. Defínelo siempre, o carga respuestas reales con --wtp-file.'
  },
  {
    title: 'Una curva de precios: ¿cuál es el mejor precio?',
    goal: 'Comparar muchos precios a la vez y hallar el que más gana.',
    read: [
      'Cada fila es un precio. El PMF baja al subir el precio; el ingreso y la ganancia suben y luego bajan.',
      'Las flechas marcan el mejor precio por ingreso y por ganancia. Con un costo por unidad (--cost) no coinciden: la ganancia prefiere un precio más alto.',
      'La "dispersión" (P10 / P50 / P90) es cuánto se mueve el resultado entre 10 grupos simulados de clientes.',
      'Esa dispersión solo cubre el azar. No cubre equivocarte en --wtp (lo veremos en las siguientes lecciones).'
    ],
    tryIt: ['un costo por unidad más alto empuja hacia arriba el precio de mayor ganancia', 'el rango empieza demasiado alto: mira el aviso sobre el extremo'],
    trap: 'Si el mejor precio queda en el extremo del rango que probaste, amplía el rango: el óptimo real puede estar fuera.'
  },
  {
    title: 'Tu supuesto decide la respuesta',
    goal: 'Hallar un precio que siga funcionando aunque te equivoques en cuánto pagan tus clientes.',
    read: [
      'Cada columna es la ganancia bajo un supuesto de WTP; --wtp-grid recibe varios rangos separados por ";".',
      'El mejor precio cambia con el supuesto. Ese es el riesgo principal, y un solo rango lo esconde.',
      'El "mejor peor caso" es el precio cuyo peor resultado es el menos malo. El "menor arrepentimiento" nunca pierde mucho frente al mejor precio de cualquier escenario.',
      'Cuando los dos coinciden, ese precio es una primera elección segura para verificar con clientes reales.'
    ],
    tryIt: ['añade un escenario pesimista y mira cómo se mueve el precio seguro'],
    trap: 'No elijas el precio que es mejor bajo tu supuesto favorito. Elige el que sobrevive a los supuestos que no puedes descartar.'
  },
  {
    title: '¿Qué tan seguro es el número?',
    goal: 'Leer un resultado como un rango, no como una cifra única.',
    read: [
      '--runs 100 repite la simulación con 100 grupos distintos de clientes.',
      'La media es el resultado típico; P10 y P90 son un grupo malo y uno bueno (el 80% de los grupos cae entre los dos).',
      'Una dispersión ancha significa que una muestra pequeña de clientes mueve mucho el resultado.'
    ],
    tryIt: ['más clientes por grupo: la dispersión se estrecha'],
    trap: 'Una corrida es un solo sorteo. Cita el rango, no un número, y recuerda que el rango no incluye un --wtp equivocado.'
  },
  {
    title: 'Funcionalidades: ¿qué mueve a los compradores?',
    goal: 'Ordenar qué funcionalidad suma o quita más compradores.',
    read: [
      'Cada funcionalidad se quita (si la ofreces) o se añade (si no la ofreces), de una en una, sobre los mismos clientes.',
      'El cambio va en puntos de PMF con un intervalo al 95%: una ganancia cuyo intervalo está lejos de cero no es ruido.',
      'Los efectos no se suman sin más: cambiar dos funcionalidades a la vez es otro experimento.',
      '--must-have NOMBRE marca algo indispensable: un cliente que lo necesita y no lo recibe nunca compra, a ningún precio.'
    ],
    tryIt: ['un indispensable que NO ofreces es un obstáculo total: quien lo necesita se va (1000 clientes, así que algunos lo necesitan)'],
    trap: 'Los nombres son de ejemplo: el motor no conoce tu producto. Di qué funcionalidades importan de verdad (--must-have, --feature-weights) antes de fiarte de un ranking.'
  },
  {
    title: 'Suscripciones: precio frente al abandono',
    goal: 'Juzgar un precio mensual por lo que vale un cliente en el tiempo, no por el primer pago.',
    read: [
      '--churn 0.05 significa que el 5% de los clientes se va cada mes.',
      'El LTV es lo que paga un comprador en el horizonte (12 meses por defecto), menos el costo si diste --cost.',
      'LTV/CAC lo compara con lo que cuesta conseguir un cliente (--cac). La recuperación es cuántos meses tarda en volver ese costo.',
      'El equilibrio y la ganancia neta usan --market-size y --fixed-cost.'
    ],
    tryIt: ['duplica el abandono y mira cómo cae el LTV/CAC'],
    trap: 'Un precio que se ve genial el primer mes puede perder dinero si los clientes se van rápido. --horizon, --discount y --cac necesitan --churn.'
  },
  {
    title: 'Préstamos: ¿qué tasa cobrar?',
    goal: 'Hallar la tasa anual que más gana una vez que aceptan los solicitantes más riesgosos.',
    read: [
      'Una tasa más alta gana más por préstamo, pero menos solicitantes la aceptan (baja la aceptación).',
      'Los que aún aceptan son más riesgosos (sube la PD promedio): es la selección adversa.',
      'Por eso la ganancia por solicitante sube, llega a un máximo y baja. La mejor tasa es el máximo, no la tasa más alta.',
      'El costo de fondeo, la pérdida en caso de incumplimiento y las tasas que aceptarían los solicitantes son SUPUESTOS TUYOS: reemplaza los valores por defecto con los de tu cartera.'
    ],
    tryIt: ['un costo de fondeo más alto sube la mejor tasa'],
    trap: 'Unidades: --lgd es una fracción (0.6), mientras que --funding, --rmax, --pd, --cap y --max-pd son porcentajes.'
  },
  {
    title: 'Compáralo con la realidad',
    goal: 'Comparar la simulación con lo que de verdad pasó y aprender qué dice eso de tu supuesto.',
    read: [
      'Ofreciste el producto a 200 personas a $49 y compraron 31 (15.5%).',
      'La simulación con --wtp 30,80 esperaba cerca del 62%: un desajuste claro.',
      'El mensaje te dice cuánto más bajo tendría que ser lo que pagan realmente para reproducir lo que viste.',
      'También lista otras causas: la audiencia, la confianza, el momento, las funcionalidades.'
    ],
    tryIt: ['con un rango de WTP más bajo, la simulación y la realidad coinciden', 'aprende qué dicen tus resultados reales sobre la demanda y el mejor precio'],
    trap: 'La simulación compara escenarios; no predice ventas. Prueba siempre el precio con clientes reales y luego trae el resultado aquí.'
  }
];

const UI = {
  title: 'PRÁCTICA: APRENDE HACIENDO',
  intro: ['Cada lección ejecuta un comando real con una semilla fija, así tu salida coincide con el texto.', 'Nada de esto está medido: los números salen de los supuestos de cada comando.'],
  start: 'Empieza con: prezzio practice 1',
  finish: 'Cuando termines, usa tus propios números: prezzio sweep MÍN MÁX --wtp-file respuestas.csv --cost C',
  lesson: (n, total, title) => `LECCIÓN ${n} DE ${total}: ${title.toUpperCase()}`,
  read: 'CÓMO LEERLO',
  tryIt: 'AHORA PRUEBA TÚ',
  trap: 'LA TRAMPA',
  next: n => `Siguiente: prezzio practice ${n}`,
  last: 'Esa fue la última lección. Ahora pruébalo con tus propios números: prezzio --help'
};

module.exports = { TEXTS, UI };
