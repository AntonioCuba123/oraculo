# Tarjeta de experimento

Una tarjeta por supuesto. Llena los puntos 1 a 6 **antes** de probar, ponle fecha y no la cambies después de ver el resultado.

**Fecha:** ______  **Decisión que quiero tomar:** ______________________

| | Pregunta | Tu respuesta |
|---|---|---|
| 1 | **Lo que sé** (tengo comprobante: recibo, cotización, registro) | |
| 2 | **Lo que supongo** (lo creo y no lo he comprobado) | |
| 3 | **El supuesto a probar**: el que más mueve el resultado y menos conozco | Creo que ______ |
| 4 | **La prueba** más barata: qué haré, con quién y en cuánto tiempo | Lo pruebo con ___ personas haciendo ______ |
| 5 | **La medida**: qué voy a contar | Mido ______ |
| 6 | **La regla**, escrita antes de probar | Sigo si ______; si no, ______ |
| 7 | **El resultado** | Pasó ______ |
| 8 | **La decisión** | Sigo / cambio ______ / paro |

## En ORACULO

Copia `casos/experimento-granola.json`, cambia los datos y ejecuta:

    node oraculo.js experimento --tarjeta mi-tarjeta.json

El comando separa datos de supuestos, ordena cuál pesa más dentro de tu duda, calcula la regla de la prueba y, cuando anotas `compraron`, la aplica y actualiza lo que pagarían.

| En el archivo | Qué pones |
|---|---|
| `simulacion` | `min` y `max`: precios a probar |
| `meta` | Utilidad neta mínima al mes (0 = no perder) |
| `supuestos` | `wtp`, `cost`, `fixed-cost` y `market-size`, cada uno con `valor` y `origen` |
| `origen` | `dato`, `supuesto` o `aprendido`. `dato` y `aprendido` piden `fuente`; `supuesto` pide `desde` y `hasta` |
| `prueba` | `descripcion`, `precio`, `personas`; `minimo` es opcional (si no, sale de tu meta); `compraron` cuando termines; `otros_precios` si probaste más de uno |

Sirve para un producto con precio, costo, gasto fijo y clientes posibles al mes. No cubre abandono de clientes, varios planes ni créditos.

## Cuánto vale tu prueba

| Evidencia | Ejemplo | Fuerza |
|---|---|---|
| Opinión | "Qué rico, yo lo compraría" | Casi ninguna |
| Encuesta | "¿Cuánto pagarías?" | Débil: es intención |
| Oferta real con precio | Cotización, preventa | Buena |
| Pago | Te dejan la plata | La más fuerte |

## Cuánto te dice una muestra

Si cerca de la mitad compra, el margen al 95% es más o menos:

| Personas | Margen |
|---|---|
| 20 | ±22 puntos |
| 50 | ±14 puntos |
| 100 | ±10 puntos |

Con pocas personas se descartan errores grandes, no se afina un precio.

## Antes de creerte el resultado

- ¿Preguntaste solo a conocidos?
- ¿Probaste dos precios **al mismo tiempo** y repartiste al azar quién ve cuál? Si cambiaste de precio de una semana a otra, también cambió todo lo demás.
- ¿Contaste a todos los que vieron la oferta, no solo a los que respondieron?
