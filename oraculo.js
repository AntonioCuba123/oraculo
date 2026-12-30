#!/usr/bin/env node
// Arranque de ORACULO: usa el simulador y los datos incluidos en esta carpeta. No necesita internet.
//
//   node oraculo.js --help
//   node oraculo.js verificar
//   node oraculo.js precio --preset desayunos.json
//   node oraculo.js aprender --preset desayunos.json --observado "29:9/40"
//   node oraculo.js planes --planes casos/planes-turnito.csv --market-size 800
//   node oraculo.js experimento --tarjeta casos/experimento-granola.json

const fs = require('fs');
const path = require('path');

function salir(mensaje) {
  console.error(`Error: ${mensaje}`);
  process.exit(1);
}

if (Number(process.versions.node.split('.')[0]) < 20) {
  salir(`tu Node.js es ${process.versions.node} y hace falta el 20 o superior. Instala la version LTS desde https://nodejs.org`);
}

const { main, COMANDOS } = require('./motor/oraculo.js');

// Mismo caso y misma semilla: el resultado debe coincidir en cualquier computadora.
const ESPERADO = 'Precio que maximiza utilidad: S/ 32.00 (compran 52.0%)';
const DATOS_GUARDADOS = { finko: 'local', climarket: 'snapshot' };

async function verificar() {
  const reporte = await COMANDOS.precio.ejecutar({ preset: path.join(__dirname, 'motor', 'caso-verificacion.json'), ...DATOS_GUARDADOS });
  if (!reporte.includes(ESPERADO)) throw new Error('la simulacion corrio, pero el resultado no es el esperado. Vuelve a descargar la carpeta');
  console.log(`Node.js ${process.versions.node} en ${process.platform}`);
  console.log('LISTO: ORACULO funciona en tu computadora.');
}

const args = process.argv.slice(2);

// Un archivo incluido (casos/, mi-negocio.json) se encuentra aunque ejecutes desde otra carpeta.
for (const opcion of ['--preset', '--wtp-file', '--cotizaciones', '--planes', '--tarjeta']) {
  const i = args.indexOf(opcion);
  if (i >= 0 && args[i + 1] && !fs.existsSync(args[i + 1]) && fs.existsSync(path.join(__dirname, args[i + 1]))) {
    args[i + 1] = path.join(__dirname, args[i + 1]);
  }
}

// Datos guardados por defecto: todos ven lo mismo y nada depende de la red.
if (args[0] === 'precio' || args[0] === 'tasa') {
  for (const [opcion, valor] of Object.entries(DATOS_GUARDADOS)) {
    if (!args.includes(`--${opcion}`)) args.push(`--${opcion}`, valor);
  }
}

(args[0] === 'verificar' && args.length === 1 ? verificar() : main(args)).catch((e) => salir(e.message));
