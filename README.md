<p align="center"><a href="https://oraculo-webinar.acuba0103.workers.dev"><img src="docs/img/banner.png" alt="¿Pusiste tu precio al ojo? Ensáyalo antes de poner tu plata." width="100%"></a></p>

# ORACULO: ensaya tu negocio antes de invertir

Kit del webinar **Hackea tu negocio. Antes del mercado.** (14 de enero de 2027, 18:00, hora de Perú).

ORACULO crea clientes simulados y calcula qué pasaría con tu precio, tu utilidad y tu costo fijo **si tus supuestos fueran ciertos**. No predice ventas ni decide por ti: te muestra qué supuesto conviene comprobar antes de poner tu plata.

**[Inscríbete gratis al webinar](https://oraculo-webinar.acuba0103.workers.dev)** y prueba el simulador desde el navegador.

<p align="center"><img src="docs/img/puesto.png" alt="Un puesto en pixel art atendido por un pulpo: la gente compra o sigue de largo según el precio." width="70%"></p>

Funciona sin internet una vez instalado y tus números no salen de tu computadora. La excepción es `entrevistar`, que es opcional (ver abajo).

## 1. Instala (10 minutos, antes del webinar)

**Paso 1. Node.js 20 o superior.** Descarga la versión LTS desde [nodejs.org](https://nodejs.org) e instálala con las opciones por defecto.

**Paso 2. Abre la terminal.**

- **Windows:** menú Inicio, escribe `cmd` y abre **Símbolo del sistema**. Usa esa ventana y no PowerShell, que suele bloquear los comandos de npm.
- **macOS:** abre la aplicación **Terminal**.
- **Linux:** abre tu terminal habitual.

Escribe `node -v`. Debe responder `v20` o un número mayor.

**Paso 3. Obtén ORACULO.** Elige una sola opción:

| Opción | Qué hacer | Cómo se escribe cada comando |
|---|---|---|
| A. Descarga (recomendada) | [Descarga el ZIP](https://github.com/AntonioCuba123/oraculo/archive/refs/heads/main.zip), descomprímelo y entra a la carpeta `oraculo-main` con `cd` | `node oraculo.js ...` |
| B. npm | `npm install -g @ricardocuba/oraculo` | `oraculo ...` |

Entra a la carpeta donde está el archivo `oraculo.js`: en Windows, a veces queda una `oraculo-main` dentro de otra. Para hacerlo, escribe `cd`, un espacio, arrastra la carpeta a la ventana y presiona Enter.

El nombre completo es `@ricardocuba/oraculo`. En npm existe otro paquete llamado solo `oraculo`: es de otro autor y no tiene relación con este.

**Paso 4. Comprueba.**

```
node oraculo.js verificar
node oraculo.js --help        # comandos; <comando> --help muestra sus opciones
node oraculo.js experimento --tarjeta casos/experimento-granola.json --voz   # ademas lo dice en voz alta
```

Si termina en `LISTO: ORACULO funciona en tu computadora.`, ya estás.

Los ejemplos que siguen usan la opción A. Con la opción B, cambia `node oraculo.js` por `oraculo`.

<p align="center"><img src="docs/img/mesa.jpg" alt="Cinco sabios sentados alrededor de una mesa roja con un pulpo al centro." width="60%"><br><em>Cinco genios. Ni uno sabe cuánto cobrar.</em></p>

## 2. Ejercicios

Hay diez casos de negocio en [EJERCICIOS.md](EJERCICIOS.md), de agro, metalmecánica, finanzas, consumo masivo y servicios, con números inventados, en cinco niveles de dificultad. En cada uno identificas la decisión, los datos y los supuestos, armas el comando con la guía y lo ejecutas.

Son los mismos diez de la [página del webinar](https://oraculo-webinar.acuba0103.workers.dev/#casos):

| Caso | Nivel | Sector | La pregunta |
|---|---|---|---|
| [1. La salsa de Rosa](EJERCICIOS.md#caso-1-la-salsa-de-rosa) | 1 | Consumo masivo | ¿Vender más soles o ganar más? |
| [2. La palta de Julio](EJERCICIOS.md#caso-2-la-palta-de-julio) | 1 | Agro | "Es solo un sol o dos". |
| [3. La lavandería de Nora](EJERCICIOS.md#caso-3-la-lavandería-de-nora) | 2 | Servicios | Local chico o local grande. |
| [4. La quesería de Elena](EJERCICIOS.md#caso-4-la-quesería-de-elena) | 2 | Agro | Llega una marca grande. |
| [5. Los chifles de tu socio](EJERCICIOS.md#caso-5-los-chifles-de-tu-socio) | 3 | Consumo masivo | Promete una fortuna. ¿Le crees? |
| [6. Las rejas de Víctor](EJERCICIOS.md#caso-6-las-rejas-de-víctor) | 3 | Metalmecánica | Una soldadora nueva sobre la mesa. |
| [7. Los soportes de Carmen](EJERCICIOS.md#caso-7-los-soportes-de-carmen) | 4 | Metalmecánica | Lo que dicen catorce cotizaciones. |
| [8. El plan de Raúl](EJERCICIOS.md#caso-8-el-plan-de-mantenimiento-de-raúl) | 4 | Servicios | Cuánto vale que el cliente se quede. |
| [9. La financiera de Patricia](EJERCICIOS.md#caso-9-la-financiera-de-patricia) | 5 | Finanzas | ¿Cobrar lo más alto posible? |
| [10. Las bodegas dejan de pagar](EJERCICIOS.md#caso-10-cuando-las-bodegas-dejan-de-pagar) | 5 | Finanzas | ¿Cuándo dejas de prestar? |

La carpeta `casos/` no contiene los diez: guarda archivos de datos que usan algunos comandos: las cotizaciones de Carmen, respuestas de ejemplo de una lavandería, la tarjeta de la granola, los planes de Turnito y [encuestas sintéticas](EJERCICIOS.md#variante-con-respuestas-de-una-encuesta) para los casos 1, 2, 4, 5, 6 y 8.

Las soluciones están en [SOLUCIONES.md](SOLUCIONES.md) y las salidas correctas en `salidas/ejercicios`.

Hay además un caso extra sobre varios planes a la vez (Turnito), que usa el comando `planes`.

Si agregas `--grafico` a `precio`, `tasa` o `planes`, primero sale **la gran foto** (cuánto ganas, tus criterios y qué comprobar) y después tres preguntas con sus gráficos. Con `--grafico --detalle` salen además el reporte completo y todos los gráficos, cada uno con su lectura. En `aprender`, `--grafico` agrega los gráficos al final del reporte. En `precio` y `planes` puedes añadir tus criterios (`--colchon-min 30 --recuperar-en 6 --perdida-max 10`); sin ellos, el texto describe pero no califica. Cada gráfico lleva un número:

| N.º | Gráfico | `precio` | `tasa` | `planes` | `aprender` |
|---|---|---|---|---|---|
| 1 | Curva de precios o tasas | sí | sí | | |
| 2 | Reparto entre planes | | | sí | |
| 3 | Cascada del ingreso a la utilidad | | sí | | |
| 4 | Qué supuesto pesa más | sí | sí | sí | |
| 5 | Regla de equilibrio | sí | | sí | |
| 6 | Embudo | sí | | sí | |
| 7 | Antes y después | sí | sí | sí | |
| 8 | A dónde van los clientes si quitas un plan | | | sí | |
| 9 | Clientes mes a mes | con `--churn` | | con `--churn` | |
| 10 | Caja acumulada | con `--churn` | | con `--churn` | |
| 11 | Histograma de réplicas | sí | sí | sí | |
| 12 | Mapa de calor de dos supuestos | sí | sí | | |
| 13 | Rango de duda | | | | sí |
| 14 | Semáforo de supuestos | sí | sí | sí | |

Para pasar del supuesto a la prueba, usa la [tarjeta de experimento](TARJETA.md) ejecútala con `node oraculo.js experimento --tarjeta casos/experimento-granola.json` y mira el [caso completo de la granola de Lucía](CASO-EXPERIMENTO.md).

## 3. Tu negocio

Abre `mi-negocio.json` con el Bloc de notas (Windows) o TextEdit (macOS), cambia los números en las dos secciones y guarda.

```
node oraculo.js precio --preset mi-negocio.json --umbral utilidad-minima=TU_META
```

`TU_META` es tu gasto fijo dividido entre tus clientes potenciales. Si instalaste con npm, crea tu propio archivo `mi-negocio.json` en la carpeta donde estás y copia ahí el contenido de la sección 5.

## 4. Si algo falla

| Mensaje | Causa y solución |
|---|---|
| `node` no se reconoce, o `command not found: node` | Falta Node.js o la terminal estaba abierta durante la instalación. Ciérrala y abre otra |
| `Cannot find module ... oraculo.js` | No estás en la carpeta de ORACULO. Entra con `cd` |
| `la ejecución de scripts está deshabilitada` | Estás en PowerShell. Usa Símbolo del sistema |
| `EACCES` al instalar con npm | Usa la opción A, que no necesita permisos |
| `--wtp debe ser "min,max"` o `Argumento inesperado` | Escribe el rango con coma, sin espacio y entre comillas: `--wtp "20,45"` |
| `no es un JSON valido` | Sobra o falta una coma o una comilla en tu archivo. Vuelve a copiar el de la sección 5 |
| Un error sobre `--actual` | Debe ser uno de los precios probados. Con `min` 19 y `max` 39 son los enteros; en otro rango, quita `--actual` |

**Sin poder instalar:** sigue los ejercicios con los archivos de la carpeta `salidas`.

## 5. Contenido de `mi-negocio.json`

```json
{
  "precio": {
    "min": 19,
    "max": 39,
    "wtp": "20,45",
    "cost": 16,
    "fixed-cost": 2400,
    "market-size": 400,
    "runs": 100
  },
  "aprender": {
    "min": 19,
    "max": 39,
    "wtp": "20,45",
    "cost": 16,
    "step": 1
  }
}
```

<p align="center"><img src="docs/img/mano.jpg" alt="Una mano suelta una tablilla rota con un foco apagado; otra sostiene una con un foco encendido." width="45%"><br><em>Abandonar una mala idea a tiempo también es ganar.</em></p>

## Fuentes y créditos

- ORACULO: licencia MIT.
- Simulador: [prezzio](https://github.com/AntonioCuba123/prezzio), licencia MIT, incluido en `motor/prezzio`.
- Datos de contexto: BCRP y Banco Mundial (Pink Sheet), copia del 3 de diciembre de 2026. Índice de canasta de climarket del 22 de diciembre de 2026; no es el IPC oficial. No modifican la simulación.

## Entrevistas con agentes de IA (opcional)

`entrevistar` crea clientes simulados con un modelo de Claude y les pregunta por qué **no** comprarían. Devuelve los frenos agrupados y qué comprobar primero con gente real.

```bash
npm install @anthropic-ai/sdk        # en la carpeta descargada; la version de npm aun no trae entrevistar
ant auth login                       # o define ANTHROPIC_API_KEY, ant: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
node oraculo.js entrevistar --producto "granola artesanal de 250 g" --precio 19 --cliente "oficinista en Lima"
```

- **Envía** tu producto, precio y descripción del cliente a la API de Claude. No pongas datos personales.
- **Cuesta** dinero en tu cuenta de la API: cada ronda muestra el costo aproximado.
- **No mide demanda.** Un agente no paga. Son hipótesis para preguntar a personas.
