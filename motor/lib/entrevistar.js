// Entrevistas a clientes simulados con agentes de IA: por que NO te comprarian y que comprobar primero.
//
// Es el unico comando que usa internet: envia tu producto, precio y cliente a la API de Claude.
// Las respuestas son hipotesis para preguntar a gente real; no miden demanda.

const { requerir, num } = require('./args');

const OPCIONES = ['producto', 'precio', 'cliente', 'n', 'moneda', 'modelo'];

const MODELO = 'claude-haiku-5-5';
// USD por millon de tokens (entrada, salida). Solo para estimar; vale para claude-haiku-5-5.
const TARIFA = { 'claude-haiku-5-5': [0.10, 0.50] };
const EN_PARALELO = 5;

// Cada cliente combina una situacion de plata con una actitud: 6 x 6 = 36 perfiles distintos.
const SITUACIONES = [
  'llegas justo a fin de mes y cuidas cada sol',
  'tienes un ingreso estable pero muchos gastos fijos',
  'te va bien y pagas mas si te ahorra tiempo',
  'tus ingresos cambian mucho de un mes a otro',
  'acabas de empezar a trabajar y todavia no ahorras',
  'mantienes a tu familia y decides las compras de la casa'
];
const ACTITUDES = [
  'desconfias de lo que no conoces',
  'ya le compras a otro y estas conforme',
  'te gusta probar cosas nuevas, pero rara vez repites',
  'comparas precios antes de decidir',
  'compras por recomendacion de conocidos',
  'crees que podrias hacerlo tu mismo'
];

// categoria -> [como se muestra, que comprobar con gente real]
const FRENOS = {
  precio: ['Le parece caro', 'Ofrece el producto a ese precio a 10 personas y cuenta cuantas pagan.'],
  no_lo_necesito: ['No lo necesita', 'Pregunta a 10 personas como resuelven hoy ese problema y cada cuanto les pasa.'],
  desconfianza: ['No confia todavia', 'Ofrece una muestra o una garantia y mira si cambia la respuesta.'],
  ya_tiene_alternativa: ['Ya compra otra cosa', 'Pregunta a quien le compran hoy, cuanto pagan y que les molesta.'],
  no_entiende: ['No entiende la oferta', 'Explicalo en una frase a 5 personas y pideles que te lo repitan.'],
  acceso: ['Le complica conseguirlo', 'Pregunta donde y cuando lo comprarian, y como pagarian.'],
  otro: ['Otro motivo', 'Lee las frases de abajo y preguntalas tal cual a gente real.']
};

const ESQUEMA = {
  type: 'object',
  properties: {
    compraria: { type: 'string', enum: ['si', 'no', 'no_se'] },
    freno: { type: 'string', enum: Object.keys(FRENOS) },
    frase: { type: 'string', description: 'Lo principal que te frena, en primera persona y en menos de 20 palabras' }
  },
  required: ['compraria', 'freno', 'frase'],
  additionalProperties: false
};

const SISTEMA = 'Haces de un posible cliente en un estudio para que un emprendedor descubra por que NO le comprarian. ' +
  'Responde como la persona descrita, en espanol sencillo de Peru. No animes ni felicites: si dudas, dilo. ' +
  'No inventes datos sobre el producto que no te hayan dado.';

const perfil = (i) => `${SITUACIONES[i % 6]}; ${ACTITUDES[(i + Math.floor(i / 6)) % 6]}`;

function clienteAnthropic() {
  let Anthropic;
  try {
    Anthropic = require('@anthropic-ai/sdk');
  } catch {
    throw new Error('Para entrevistar falta una libreria. Instalala una vez con: npm install @anthropic-ai/sdk');
  }
  return new (Anthropic.default || Anthropic)();
}

function explicar(e) {
  const sinClave = e.status === 401 || /authentication method|api.?key|authToken/i.test(e.message);
  if (sinClave) return new Error('No hay una sesion valida para la API de Claude. Ejecuta "ant auth login" o define ANTHROPIC_API_KEY.');
  if (/credit balance is too low/i.test(e.message)) return new Error('Tu cuenta de la API de Claude no tiene saldo. Recargalo en https://platform.claude.com (Billing) y vuelve a intentar.');
  if (e.status === undefined) return new Error(`No se pudo conectar con la API de Claude (${e.message}). Revisa tu internet.`);
  return new Error(`La API de Claude respondio con un error ${e.status}: ${e.message}`);
}

async function entrevistar(cliente, modelo, oferta, i) {
  const r = await cliente.messages.create({
    model: modelo,
    max_tokens: 4000,
    system: SISTEMA,
    messages: [{ role: 'user', content: `Tu eres: ${oferta.cliente}. Ademas, ${perfil(i)}.\n\nTe ofrecen: ${oferta.producto}\nPrecio: ${oferta.precio}\n\nComprarias?` }],
    output_config: { effort: 'low', format: { type: 'json_schema', schema: ESQUEMA } }
  });
  const uso = [r.usage.input_tokens, r.usage.output_tokens];
  const texto = r.content.find((b) => b.type === 'text');
  if (r.stop_reason !== 'end_turn' || !texto) return { uso };
  try {
    const d = JSON.parse(texto.text);
    return FRENOS[d.freno] ? { uso, respuesta: d } : { uso };
  } catch {
    return { uso };
  }
}

async function construir(opts, { crearCliente = clienteAnthropic, avisar = (t) => console.error(t) } = {}) {
  requerir(opts, ['producto', 'precio', 'cliente']);
  const precio = num(opts, 'precio');
  if (precio <= 0) throw new Error('--precio debe ser mayor que 0');
  const n = opts.n === undefined ? 30 : num(opts, 'n');
  if (!Number.isInteger(n) || n < 5 || n > 100) throw new Error('--n debe ser un numero entero de 5 a 100');
  const modelo = opts.modelo || MODELO;
  const oferta = { producto: opts.producto, cliente: opts.cliente, precio: `${opts.moneda || 'S/'} ${precio}` };

  const cliente = crearCliente();
  avisar(`Se envia tu producto, precio y cliente a la API de Claude (${n} entrevistas con ${modelo}). Tiene un costo en tu cuenta.`);

  // La primera va sola: si falta la clave o no hay internet, falla una vez y no n veces.
  const resultados = [];
  try {
    resultados.push(await entrevistar(cliente, modelo, oferta, 0));
  } catch (e) {
    throw explicar(e);
  }
  let perdidas = 0;
  let siguiente = 1;
  await Promise.all(Array.from({ length: EN_PARALELO }, async () => {
    while (siguiente < n) {
      const i = siguiente++;
      try { resultados.push(await entrevistar(cliente, modelo, oferta, i)); } catch { perdidas++; }
    }
  }));

  return reporte({ oferta, modelo, n, resultados, perdidas });
}

function reporte({ oferta, modelo, n, resultados, perdidas }) {
  const validas = resultados.map((r) => r.respuesta).filter(Boolean);
  if (!validas.length) throw new Error('Ninguna entrevista devolvio una respuesta utilizable. Vuelve a intentar.');
  const cuantos = (v) => validas.filter((r) => r.compraria === v).length;

  // Los frenos se cuentan solo entre quienes no dijeron "si"
  const dudan = validas.filter((r) => r.compraria !== 'si');
  const grupos = Object.keys(FRENOS)
    .map((freno) => ({ freno, casos: dudan.filter((r) => r.freno === freno) }))
    .filter((g) => g.casos.length)
    .sort((a, b) => b.casos.length - a.casos.length);

  const lineas = [
    'ENTREVISTAS SIMULADAS CON IA',
    `${oferta.producto} a ${oferta.precio}, para: ${oferta.cliente}`,
    '',
    `Respondieron ${validas.length} de ${n}: ${cuantos('si')} dicen que si, ${cuantos('no')} que no, ${cuantos('no_se')} no saben.`,
    'Ese conteo NO es demanda: un agente no paga y suele ser complaciente.',
    ''
  ];
  if (grupos.length) {
    lineas.push('POR QUE DUDAN');
    for (const g of grupos) {
      lineas.push(`  ${String(g.casos.length).padStart(3)}  ${FRENOS[g.freno][0]}`);
      for (const c of g.casos.slice(0, 2)) lineas.push(`         "${c.frase}"`);
    }
    lineas.push('', 'COMPRUEBA PRIMERO (con gente real)', `  ${FRENOS[grupos[0].freno][1]}`,
      '  Escribe antes la regla: cuantos tienen que pagar para que sigas.');
  } else {
    lineas.push('Nadie dudo. Desconfia: comprueba con gente real que paguen antes de invertir.');
  }

  const faltan = n - validas.length;
  if (faltan) lineas.push('', `Sin respuesta: ${faltan}${perdidas ? ` (${perdidas} por errores de la API)` : ''}.`);
  const tarifa = TARIFA[modelo];
  if (tarifa) {
    const usd = resultados.reduce((s, r) => s + (r.uso[0] * tarifa[0] + r.uso[1] * tarifa[1]) / 1e6, 0);
    lineas.push('', `Costo aproximado de esta ronda: US$ ${usd.toFixed(4)} (${modelo}).`);
  }
  return lineas.join('\n');
}

module.exports = { OPCIONES, construir, perfil, ESQUEMA };
