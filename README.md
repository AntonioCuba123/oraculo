# ORACULO: ensaya tu negocio antes de invertir

Kit del webinar **Hackea tu negocio. Antes del mercado.** (14 de enero de 2027, 18:00, hora de Perú).

ORACULO crea clientes simulados y calcula qué pasaría con tu precio, tu utilidad y tu costo fijo **si tus supuestos fueran ciertos**. No predice ventas ni decide por ti: te muestra qué supuesto conviene comprobar antes de poner tu plata.

Funciona sin internet una vez instalado y tus números no salen de tu computadora.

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
```

Si termina en `LISTO: ORACULO funciona en tu computadora.`, ya estás.

Los ejemplos que siguen usan la opción A. Con la opción B, cambia `node oraculo.js` por `oraculo`.

## 2. El caso: cajas de desayuno a domicilio

**Los números son inventados para practicar.** Alguien evalúa lanzar cajas de desayuno:

| Supuesto | Valor | En `desayunos.json` |
|---|---|---|
| Lo que pagarían los clientes | entre S/ 20 y S/ 45 | `wtp` |
| Costo de cada caja, con envío | S/ 16 | `cost` |
| Gasto fijo del primer mes | S/ 2 400 | `fixed-cost` |
| Clientes potenciales | 400 | `market-size` |
| Precios que quiere probar | de S/ 19 a S/ 39 | `min`, `max` |

La pregunta: **¿pone su plata o todavía no?**

## 3. Ejercicio

**A. Corre el caso.**

```
node oraculo.js precio --preset desayunos.json --actual 29
```

Busca tres líneas: el precio que maximiza la utilidad, los compradores esperados y la utilidad neta esperada.

**B. Ponle una meta.** Para cubrir S/ 2 400 con 400 clientes potenciales, cada uno debe dejar S/ 6 en promedio (2 400 ÷ 400), compre o no.

```
node oraculo.js precio --preset desayunos.json --umbral utilidad-minima=6 --escenarios --delta 20
```

`--escenarios --delta 20` mueve tus supuestos 20% en contra y 20% a favor.

**C. Rompe un supuesto.** ¿Y si la caja cuesta S/ 19 y no S/ 16? Anota tu respuesta antes de correrlo.

```
node oraculo.js precio --preset desayunos.json --cost 19 --umbral utilidad-minima=6
```

**D. Trae un dato real.** Imagina que ofreciste la caja a S/ 29 a 40 personas y compraron 9.

```
node oraculo.js aprender --preset desayunos.json --observado "29:9/40"
```

**E. Tu negocio.** Abre `mi-negocio.json` con el Bloc de notas (Windows) o TextEdit (macOS), cambia los números en las dos secciones y guarda.

```
node oraculo.js precio --preset mi-negocio.json --umbral utilidad-minima=TU_META
```

`TU_META` es tu gasto fijo dividido entre tus clientes potenciales. Si instalaste con npm, crea tu propio archivo `mi-negocio.json` en la carpeta donde estás y copia ahí el contenido de la sección 5.

Las salidas correctas del caso están en la carpeta `salidas`.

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

**Sin poder instalar:** sigue el ejercicio con los archivos de la carpeta `salidas`.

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

## Fuentes y créditos

- ORACULO: licencia MIT.
- Simulador: [prezzio](https://github.com/AntonioCuba123/prezzio), licencia MIT, incluido en `motor/prezzio`.
- Datos de contexto: BCRP y Banco Mundial (Pink Sheet), copia del 3 de diciembre de 2026. Índice de canasta de climarket del 22 de diciembre de 2026; no es el IPC oficial. No modifican la simulación.
