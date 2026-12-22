// Precios de la competencia (solo comando precio): muestra lo que climarket indexa para un producto.
//
// Entrada: un archivo JSON con la respuesta de la busqueda de climarket (market_search / POST /products/search):
//   { "query": "...", "results": [ { "product_id", "name", "price", "list_price", "store_name", "currency", "queried_at" } ] }
// oraculo no consulta la busqueda en vivo: es lenta (puede pasar de 90 s) y escribe en la base de climarket.
// Lo que se muestra es la OFERTA de las tiendas, no lo que los clientes estarian dispuestos a pagar.
// Es contexto: no altera la simulacion ni reemplaza --wtp.

const fs = require('fs');
const path = require('path');
const { money } = require('./formato');
const { buscar, PAISES, LIMITE_MAXIMO } = require('./fuentes/climarket-busqueda');

const OPCIONES = ['competencia', 'competencia-producto']; // admitidas en un preset
const OPCIONES_CLI = [...OPCIONES, 'competencia-nombre-exacto']; // la bandera solo va en la linea de comandos
const MONEDA = 'PEN';
const DIAS_ANTIGUO = 30; // un precio observado hace mas dias que esto no entra en el resumen entre tiendas
const MS_DIA = 24 * 60 * 60 * 1000;

// Minusculas, sin tildes y con espacios simples: para comparar nombres.
function normalizar(texto) {
  return String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function mediana(valores) {
  const v = [...valores].sort((a, b) => a - b);
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

// Lee y valida el archivo. Devuelve { consulta, filas, descartadas }.
function cargar(ruta) {
  let datos;
  try {
    datos = JSON.parse(fs.readFileSync(ruta, 'utf8'));
  } catch (e) {
    if (e.code === 'ENOENT') throw new Error(`No existe el archivo de competencia: ${ruta}`);
    throw new Error(`El archivo de competencia ${ruta} no es un JSON valido: ${e.message}`);
  }
  const lista = datos && Array.isArray(datos.results) ? datos.results : null;
  if (!lista) throw new Error(`El archivo de competencia ${ruta} debe tener una lista "results" (la respuesta de market_search)`);
  const descartadas = { sinPrecio: 0, otraMoneda: 0, sinFecha: 0 };
  const filas = [];
  for (const r of lista) {
    const precio = Number(r && r.price);
    if (!r || !Number.isFinite(precio) || precio <= 0) { descartadas.sinPrecio += 1; continue; }
    if (r.currency !== MONEDA) { descartadas.otraMoneda += 1; continue; }
    const fecha = r.queried_at ? new Date(r.queried_at) : null;
    if (!fecha || Number.isNaN(fecha.getTime())) descartadas.sinFecha += 1;
    filas.push({
      id: r.product_id === undefined ? '' : String(r.product_id),
      nombre: String(r.name || '').trim(),
      tienda: String(r.store_name || r.store || 'sin tienda'),
      precio,
      lista: Number.isFinite(Number(r.list_price)) && Number(r.list_price) > 0 ? Number(r.list_price) : null,
      fecha: fecha && !Number.isNaN(fecha.getTime()) ? fecha : null
    });
  }
  return { consulta: String(datos.query || ''), filas, descartadas };
}

// Palabras de envase que no distinguen un producto de otro.
const PALABRAS_ENVASE = new Set(['de', 'del', 'la', 'el', 'bolsa', 'botella', 'doypack', 'paquete', 'frasco', 'sobre']);

// Clave para reconocer el mismo producto bajo nombres parecidos: sin tildes ni mayusculas, unidades unificadas
// (10 Kg = 10kg, 750 gr = 750g, 900 ml = 900ml), sin palabras de envase y sin importar el orden de las palabras.
// Es conservadora: dos nombres solo coinciden si tienen las mismas palabras y la misma presentacion.
function claveProducto(nombre) {
  const t = normalizar(nombre)
    .replace(/(\d+(?:[.,]\d+)?)\s*(?:kilogramos?|kilos?|kgs?)\b/g, '$1kg')
    .replace(/(\d+(?:[.,]\d+)?)\s*(?:gramos?|grs?|g)\b/g, '$1g')
    .replace(/(\d+(?:[.,]\d+)?)\s*(?:mililitros?|mls?)\b/g, '$1ml')
    .replace(/(\d+(?:[.,]\d+)?)\s*(?:litros?|lts?|l)\b/g, '$1l');
  const palabras = t.split(/[^a-z0-9.,]+/).map((w) => w.replace(/^[.,]+|[.,]+$/g, '')).filter((w) => w && !PALABRAS_ENVASE.has(w));
  return [...new Set(palabras)].sort().join(' ');
}

// Un producto por clave. Por tienda se queda con la fila mas reciente. Guarda los nombres distintos que se unificaron.
// Con exacto = true solo se agrupan los nombres identicos (sin tildes ni mayusculas): no se unifica ninguna variante.
function agrupar(filas, { exacto = false } = {}) {
  const grupos = new Map();
  for (const f of filas) {
    const clave = exacto ? normalizar(f.nombre) : (claveProducto(f.nombre) || normalizar(f.nombre));
    if (!grupos.has(clave)) grupos.set(clave, { nombre: f.nombre, nombres: new Set(), filas: new Map() });
    const g = grupos.get(clave);
    g.nombres.add(f.nombre);
    const previa = g.filas.get(f.tienda);
    if (!previa || (f.fecha && (!previa.fecha || f.fecha > previa.fecha))) g.filas.set(f.tienda, f);
  }
  return [...grupos.values()]
    .map((g) => ({ nombre: g.nombre, nombres: [...g.nombres].sort((a, b) => a.localeCompare(b, 'es')), filas: [...g.filas.values()].sort((a, b) => a.precio - b.precio) }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

// Valida las opciones y carga el archivo antes de simular. Devuelve undefined si no se pidio competencia.
function preparar(opts) {
  if (opts['competencia-producto'] !== undefined && opts.competencia === undefined) {
    throw new Error('--competencia-producto necesita --competencia ARCHIVO.json');
  }
  if (opts['competencia-nombre-exacto'] !== undefined && opts.competencia === undefined) {
    throw new Error('--competencia-nombre-exacto necesita --competencia ARCHIVO.json');
  }
  if (opts.competencia === undefined) return undefined;
  const exacto = opts['competencia-nombre-exacto'] === true;
  const data = cargar(path.resolve(String(opts.competencia)));
  if (data.filas.length === 0) throw new Error('El archivo de competencia no tiene ningun precio en soles (PEN)');
  let grupos = agrupar(data.filas, { exacto });
  let filtro;
  if (opts['competencia-producto'] !== undefined) {
    filtro = normalizar(opts['competencia-producto']);
    if (!filtro) throw new Error('--competencia-producto no puede estar vacio');
    grupos = grupos.filter((g) => g.nombres.some((n) => normalizar(n).includes(filtro)));
    if (grupos.length === 0) throw new Error(`Ningun producto del archivo de competencia contiene "${opts['competencia-producto']}"`);
  }
  return { ...data, grupos, filtro, exacto };
}

function haceDias(fecha, ahora) {
  if (!fecha) return null;
  return Math.max(0, Math.floor((ahora - fecha) / MS_DIA));
}

function textoEdad(dias) {
  if (dias === null) return 'sin fecha';
  if (dias === 0) return 'hoy';
  return `hace ${dias} dia${dias === 1 ? '' : 's'}`;
}

// Lineas del reporte y avisos. ctx: { precioOptimo, ahora }. opts: las del usuario.
function lineas(data, opts, ctx) {
  const ahora = ctx.ahora || new Date();
  const L = ['--- Precios de la competencia (climarket; no altera la simulacion) ---'];
  const avisos = [];
  const tiendas = new Set(data.filas.map((f) => f.tienda));
  L.push(`- Busqueda: "${data.consulta}" | ${data.filas.length} precios en soles de ${tiendas.size} tienda(s)` +
    (data.filtro ? ` | filtro: "${opts['competencia-producto']}"` : '') +
    (data.exacto ? ' | nombres exactos (sin unificar variantes)' : ''));

  let hayAntiguos = false;
  let unificados = 0;
  for (const g of data.grupos) {
    L.push(`- ${g.nombre}`);
    if (g.nombres.length > 1) {
      unificados += 1;
      L.push(`    (unificados por nombre parecido: ${g.nombres.join(' / ')})`);
    }
    for (const f of g.filas) {
      const dias = haceDias(f.fecha, ahora);
      const antiguo = dias === null || dias > DIAS_ANTIGUO;
      if (antiguo) hayAntiguos = true;
      const dto = f.lista && f.lista > f.precio ? ` (lista ${money(f.lista)})` : '';
      L.push(`    ${f.tienda}: ${money(f.precio)}${dto}, ${textoEdad(dias)}${antiguo ? ' [antiguo]' : ''}`);
    }
    const frescos = g.filas.filter((f) => { const d = haceDias(f.fecha, ahora); return d !== null && d <= DIAS_ANTIGUO; });
    if (new Set(frescos.map((f) => f.tienda)).size >= 2) {
      const p = frescos.map((f) => f.precio);
      L.push(`    Entre tiendas (precios de hasta ${DIAS_ANTIGUO} dias): minimo ${money(Math.min(...p))}, mediana ${money(mediana(p))}, maximo ${money(Math.max(...p))}`);
    } else {
      L.push(`    Sin comparacion entre tiendas: hacen falta al menos 2 tiendas con precio de hasta ${DIAS_ANTIGUO} dias`);
    }
  }

  // Comparacion con el rango probado, solo si el filtro dejo exactamente un producto con 2+ tiendas frescas
  if (data.filtro) {
    if (data.grupos.length > 1) {
      avisos.push(`El filtro "${opts['competencia-producto']}" coincide con ${data.grupos.length} productos: afina el texto para compararlo con tu rango.`);
    } else {
      const frescos = data.grupos[0].filas.filter((f) => { const d = haceDias(f.fecha, ahora); return d !== null && d <= DIAS_ANTIGUO; });
      if (frescos.length >= 1) {
        const p = frescos.map((f) => f.precio);
        const lo = Math.min(...p);
        const hi = Math.max(...p);
        const pos = (x) => (x < lo ? 'por debajo' : x > hi ? 'por encima' : 'dentro');
        L.push(`- Frente a lo observado (${money(lo)} a ${money(hi)}): tu rango probado es ${money(Number(opts.min))} a ${money(Number(opts.max))}`);
        if (ctx.precioOptimo !== undefined) L.push(`  El precio que maximiza la utilidad (${money(ctx.precioOptimo)}) queda ${pos(ctx.precioOptimo)} del rango observado`);
        if (opts.actual !== undefined) L.push(`  Tu precio actual (${money(Number(opts.actual))}) queda ${pos(Number(opts.actual))} del rango observado`);
        avisos.push('Compara solo si tu precio es por la misma presentacion (peso, tamano) que el producto observado.');
      } else {
        avisos.push('Ningun precio observado del producto tiene menos de 30 dias: no se compara con tu rango.');
      }
    }
  }

  if (unificados > 0) avisos.push(`${unificados} producto(s) agrupan nombres parecidos (mismas palabras y misma presentacion, sin importar el orden ni tildes): revisa que sean realmente el mismo producto.`);
  const d = data.descartadas;
  if (d.sinPrecio || d.otraMoneda) avisos.push(`Se descartaron ${d.sinPrecio} fila(s) sin precio valido y ${d.otraMoneda} en otra moneda que ${MONEDA}.`);
  if (hayAntiguos) avisos.push(`Hay precios de la competencia de mas de ${DIAS_ANTIGUO} dias o sin fecha (marcados [antiguo]): pueden no reflejar el precio de hoy.`);
  avisos.push('Los precios de la competencia son oferta de las tiendas, no disposicion a pagar de tus clientes: no reemplazan --wtp. La busqueda es por nombre y no es exhaustiva; tiendas del mismo grupo pueden repetir el mismo precio.');
  L.push('');
  return { lineas: L, avisos };
}

const OPCIONES_GENERAR = ['consulta', 'pais', 'limite', 'linea', 'salida', 'sobrescribir'];

// Consulta la busqueda de climarket y guarda la respuesta en --salida, lista para --competencia.
// Devuelve el texto del resumen. No escribe nada si la busqueda falla o no trae resultados.
async function generar(opts) {
  if (opts.salida === undefined) throw new Error('Falta --salida ARCHIVO.json (donde guardar los precios)');
  const destino = path.resolve(String(opts.salida));
  if (!fs.existsSync(path.dirname(destino))) throw new Error(`No existe la carpeta de --salida: ${path.dirname(destino)}`);
  if (fs.existsSync(destino) && !opts.sobrescribir) throw new Error(`Ya existe ${destino}: usa otro nombre o agrega --sobrescribir`);
  const r = await buscar({ consulta: opts.consulta, pais: opts.pais, limite: opts.limite, linea: opts.linea });
  if (r.total === 0) throw new Error(`climarket no devolvio precios para "${opts.consulta}": la busqueda es por nombre y distingue tildes (usa \"coste\u00f1o\" y no \"costeno\"); prueba otra palabra (la ausencia no prueba que nadie lo venda)`);
  fs.writeFileSync(destino, JSON.stringify({ query: r.query, total: r.total, results: r.results, consultado_en: new Date().toISOString(), fuente: 'climarket market_search' }, null, 2) + '\n');

  const data = cargar(destino);
  const ahora = new Date();
  const fechas = data.filas.map((f) => f.fecha).filter(Boolean).sort((a, b) => a - b);
  const antiguos = data.filas.filter((f) => !f.fecha || (ahora - f.fecha) / MS_DIA > DIAS_ANTIGUO).length;
  const L = ['============================================================', 'ORACULO - precios de la competencia (archivo de climarket)', '============================================================', ''];
  L.push(`- Consulta: "${r.query}"` + (opts.pais ? ` | pais: ${String(opts.pais).toUpperCase()}` : ' | sin filtro de pais') + (opts.linea ? ` | linea: ${opts.linea}` : ''));
  L.push(`- Archivo escrito: ${destino}`);
  L.push(`- Filas recibidas: ${r.total} | en soles (PEN): ${data.filas.length} | tiendas: ${new Set(data.filas.map((f) => f.tienda)).size} | productos distintos: ${agrupar(data.filas).length}`);
  if (fechas.length) L.push(`- Precios observados entre ${fechas[0].toISOString().slice(0, 10)} y ${fechas[fechas.length - 1].toISOString().slice(0, 10)}; con mas de ${DIAS_ANTIGUO} dias o sin fecha: ${antiguos}`);
  L.push('', '--- Siguiente paso ---', '- Usalo en un reporte de precio: node oraculo.js precio ... --competencia ' + opts.salida + ' --competencia-producto "TEXTO"', '');
  L.push('--- Advertencias ---');
  const d = data.descartadas;
  if (d.sinPrecio || d.otraMoneda) L.push(`- Se descartaron ${d.sinPrecio} fila(s) sin precio valido y ${d.otraMoneda} en otra moneda que ${MONEDA}.`);
  if (antiguos > 0) L.push(`- ${antiguos} precio(s) tienen mas de ${DIAS_ANTIGUO} dias o no tienen fecha: el reporte los marca [antiguo].`);
  if (r.total >= (opts.limite === undefined ? LIMITE_MAXIMO : Number(opts.limite))) L.push('- La respuesta llego al limite pedido: puede haber mas filas. La busqueda trae las mas recientes y es por nombre, no exhaustiva.');
  L.push('- Cada consulta consume cuota del plan de tu clave de climarket. Son precios de la oferta, no disposicion a pagar.');
  L.push('============================================================');
  return L.join('\n');
}

module.exports = { OPCIONES, OPCIONES_CLI, OPCIONES_GENERAR, PAISES, preparar, lineas, cargar, agrupar, claveProducto, normalizar, generar, DIAS_ANTIGUO };
