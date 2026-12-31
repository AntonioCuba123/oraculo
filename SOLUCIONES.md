# Soluciones de los diez casos

Lee primero [EJERCICIOS.md](EJERCICIOS.md) e intenta cada caso y su giro. Los resultados son de la simulación y no predicen ventas. La salida completa de cada comando está en `salidas/ejercicios`.

## Caso 1. La salsa de Rosa

Costo por frasco: 2.80 + 1.20 + 0.50 = S/ 4.50. Gasto fijo: 2 400 + 600 = S/ 3 000. Los S/ 900 quedan fuera: ya se gastaron y no cambian con el precio.

```
node oraculo.js precio --min 6 --max 16 --wtp "7,15" --cost 4.5 --fixed-cost 3000 --market-size 1500 --runs 100
```

**Resultado:** S/ 9.50, compra el 67.6% y la utilidad neta del mes es S/ 2 072.50. El precio que maximiza el ingreso es S/ 7.50: vende más, pero cada frasco deja menos.

**Giro:** el punto de equilibrio es 600 frascos; se esperan unos 1 014.

**Errores frecuentes:** sumar los S/ 900 al costo; poner el gasto fijo dentro del costo por frasco.

## Caso 2. La palta de Julio

Costo por caja: 13 + 1 + 2 = S/ 16. Gasto fijo: 1 500 + 1 000 = S/ 2 500. Meta: 2 500 entre 500, S/ 5 por cliente potencial.

```
node oraculo.js precio --min 18 --max 36 --wtp "20,34" --cost 16 --fixed-cost 2500 --market-size 500 --umbral utilidad-minima=5 --runs 100
node oraculo.js precio --min 18 --max 36 --wtp "20,34" --cost 17 --fixed-cost 2500 --market-size 500 --umbral utilidad-minima=5 --runs 100
node oraculo.js precio --min 18 --max 36 --wtp "20,34" --cost 18 --fixed-cost 2500 --market-size 500 --umbral utilidad-minima=5 --runs 100
```

| Costo | Precio | Utilidad por cliente potencial | Utilidad neta del mes | Meta |
|---|---|---|---|---|
| S/ 16 | S/ 25.20 | S/ 5.68 | S/ 341.27 | cumple |
| S/ 17 | S/ 25.20 | S/ 5.06 | S/ 32.43 | cumple por muy poco |
| S/ 18 | S/ 26.10 | S/ 4.50 | S/ -250.90 | no cumple |

**Giro:** dos soles sí importan. Debe asegurar el costo en S/ 16 o conseguir más compradores.

## Caso 3. La lavandería de Nora

Costo por bolsa: 4 + 3 + 5 = S/ 12.

```
node oraculo.js precio --min 15 --max 45 --wtp-file casos/respuestas-lavanderia.csv --cost 12 --fixed-cost 1800 --market-size 250 --runs 100
node oraculo.js precio --min 15 --max 45 --wtp-file casos/respuestas-lavanderia.csv --cost 12 --fixed-cost 2400 --market-size 350 --runs 100
```

| Local | Precio | Utilidad neta del mes |
|---|---|---|
| Pequeño | S/ 24 | S/ 38.00 |
| Mayor | S/ 24 | S/ 173.20 |

Con los 8 números de ejemplo, el local mayor gana más, pero ambos quedan casi en cero. Funciona solo si de verdad hay 350 clientes potenciales y los de la avenida pagan como los del barrio, algo que la encuesta no muestra. Ocho respuestas son pocas y el reporte lo avisa. Si usaste tus respuestas, tus cifras serán otras.

## Caso 4. La quesería de Elena

Costo por molde: 11 + 1 + 2 = S/ 14.

```
node oraculo.js precio --min 16 --max 32 --wtp "18,30" --cost 14 --fixed-cost 2000 --market-size 600 --umbral utilidad-minima=4 --cruce "wtp,cost" --runs 100
```

**Resultado:** S/ 21.60 y cumple en 17 de 25 combinaciones. Con los clientes pagando 20% menos, la utilidad por cliente es S/ 2.60; con el costo 20% más alto, S/ 3.60. La socia tiene razón.

**Giro:**

```
node oraculo.js precio --min 16 --max 32 --wtp "16,26" --cost 14 --fixed-cost 2000 --market-size 600 --umbral utilidad-minima=4 --runs 100
node oraculo.js precio --min 16 --max 32 --wtp "16,26" --cost 12.5 --fixed-cost 2000 --market-size 600 --umbral utilidad-minima=4 --runs 100
```

| | Precio | Utilidad por cliente potencial | Utilidad neta del mes | Meta |
|---|---|---|---|---|
| Seguir igual | S/ 20.00 | S/ 3.53 | S/ 120.40 | no cumple |
| Producir alimento | S/ 19.20 | S/ 4.50 | S/ 698.76 | cumple |

Antes de decidir hay que saber cuánto cuesta preparar el terreno y cuánto trabajo exige: eso no está en la simulación.

## Caso 5. Los chifles de tu socio

| Supuesto | Tu socio | Corregido | Error |
|---|---|---|---|
| Costo | S/ 1.20 | S/ 2.00 | Olvidó empaque y reparto |
| Pagarían | S/ 3 a 7 | S/ 2 a 5 | Solo preguntó a conocidos |
| Gasto fijo | no lo puso | S/ 4 000 | Lo omitió |
| Clientes | 10 000 | 3 000 | Infló el mercado |

```
node oraculo.js precio --min 2 --max 7 --wtp "3,7" --cost 1.2 --runs 100
node oraculo.js precio --min 2 --max 7 --wtp "2,5" --cost 2 --fixed-cost 4000 --market-size 3000 --runs 100
```

**Resultado:** su cuenta es S/ 2.08 por 10 000. Con los datos corregidos el mejor precio es S/ 3.50 y se **pierden** S/ 1 754.50 al mes. No se firma el local.

**Giro:**

```
node oraculo.js precio --min 2 --max 7 --wtp "2,5" --cost 2.5 --fixed-cost 4000 --market-size 8000 --runs 100
```

Con el distribuidor el precio es S/ 3.75 y se ganan S/ 80.00. Es un margen mínimo y dependen de un tercero: si llega a menos compradores o sube la comisión, vuelven a perder.

## Caso 6. Las rejas de Víctor

Costo por reja: 90 + 50 = S/ 140.

```
node oraculo.js precio --min 150 --max 350 --wtp "180,320" --cost 140 --fixed-cost 8000 --market-size 150 --sensibilidad --runs 100
```

**Resultado:** S/ 230 y utilidad neta de S/ 527.50. Mover 10% lo que pagarían cambia la utilidad en un rango de S/ 29.30; mover el costo, en S/ 17.76. Conviene encuestar primero.

**Giro:**

```
node oraculo.js precio --min 150 --max 350 --wtp "180,320" --cost 120 --fixed-cost 9500 --market-size 150 --runs 100
```

Con la soldadora el precio es S/ 220 y la utilidad neta S/ 1 060.00. Deja S/ 70.40 por cliente potencial contra S/ 56.85, así que la diferencia de S/ 13.55 por cliente debe cubrir S/ 1 500 más de gasto fijo: con menos de unos 111 clientes potenciales ya no conviene.

## Caso 7. Los soportes de Carmen

```
node oraculo.js precio --min 300 --max 600 --wtp "350,550" --cost 260 --runs 100
node oraculo.js aprender --min 300 --max 600 --wtp "350,550" --cost 260 --cotizaciones casos/cotizaciones-soportes.csv --step 10
```

**Resultado:** con lo que creía, S/ 390. Las cotizaciones muestran que pagan cerca de 12% menos, un rango de unos S/ 307 a S/ 482, y el mejor precio pasa a S/ 370. La seguridad es baja: es el mejor en solo 25% de los casos que el modelo considera posibles.

Sobre el jefe de ventas: se pierde más a precios altos, pero hay ganadas y perdidas al mismo precio, así que algo más influye. Sin el plazo de cada cotización no se puede saber.

Las cotizaciones van en `aprender` y no en `--wtp-file`: una ganada solo dice que el cliente pagaba al menos ese precio.

**Giro:**

```
node oraculo.js aprender --min 300 --max 600 --wtp "350,550" --cost 290 --cotizaciones casos/cotizaciones-soportes.csv --step 10
```

El mejor precio sube a S/ 390: de un alza de S/ 30 en el costo se trasladan S/ 20. La seguridad sigue siendo baja.

## Caso 8. El plan de mantenimiento de Raúl

```
node oraculo.js precio --min 60 --max 160 --wtp "70,180" --cost 45 --fixed-cost 4000 --market-size 150 --churn 0.05 --cac 120 --horizon 12 --runs 100
node oraculo.js precio --min 60 --max 160 --wtp "70,180" --cost 45 --fixed-cost 4000 --market-size 150 --churn 0.15 --cac 120 --horizon 12 --runs 100
```

**Giro:**

```
node oraculo.js precio --min 60 --max 160 --wtp "70,180" --cost 55 --fixed-cost 4000 --market-size 150 --churn 0.05 --cac 120 --horizon 12 --runs 100
```

Los S/ 4 000 son un gasto de lanzamiento: se restan una sola vez, en el primer mes y en el año. El precio que más deja en el primer mes es S/ 115; mirando el año sube a S/ 125. La tabla compara todo a S/ 125.

| Escenario | Utilidad neta del primer mes | Valor por comprador a S/ 125 | Utilidad neta del año a S/ 125 |
|---|---|---|---|
| Costo 45, se va 5% (lo que confía Raúl) | S/ 2 100.50 | S/ 735.42 | S/ 42 064.48 |
| Costo 45, se va 15% | S/ 2 100.50 | S/ 457.47 | S/ 21 259.71 |
| Costo 55, se va 5% | S/ 1 252.00 | S/ 643.50 | S/ 35 183.67 |

Si se va el 15% y no el 5%, el año deja S/ 20 804.77 menos, aunque el primer mes se ve igual.

**Respuesta del giro:** implementa el programa. Cuesta margen cada mes, pero el cliente permanece 9.2 meses en vez de 5.7. El primer mes no ve ese efecto. La condición es que el programa de verdad baje las bajas a 5%, y eso hay que medirlo.

## Caso 9. La financiera de Patricia

```
node oraculo.js tasa --min 20 --max 90 --funding 14 --lgd 0.5 --rmax "30,90" --pd 8 --runs 100
```

**Resultado:** 53% anual. La acepta el 61.8% y la morosidad efectiva sube de 8% a 18.1%. La jefa de riesgos tiene razón en que la morosidad sube con la tasa, y por eso lo más alto no es lo mejor.

**Giro:** por cada postulante:

| Concepto | Monto |
|---|---|
| Interés cobrado | S/ 1 704.46 |
| Fondeo | S/ -457.57 |
| Préstamos no pagados | S/ -314.41 |
| Costo operativo | S/ -49.41 |
| Utilidad | S/ 883.07 |

El fondeo pesa más hoy, pero los impagos son lo que cambia en una crisis. El costo operativo sale de los S/ 80 por préstamo que puso el simulador, contados solo en quienes aceptan.

Estas cifras dependen también de los demás supuestos del simulador (monto, plazo y otros). Con los de tu cartera serían distintas.

## Caso 10. Cuando las bodegas dejan de pagar

```
node oraculo.js tasa --min 20 --max 90 --funding 14 --lgd 0.5 --rmax "30,90" --pd 20 --runs 100
node oraculo.js tasa --min 20 --max 90 --funding 14 --lgd 0.5 --rmax "30,90" --pd 25 --runs 100
node oraculo.js tasa --min 20 --max 90 --funding 14 --lgd 0.5 --rmax "30,90" --pd 30 --runs 100
```

**Giro:**

```
node oraculo.js tasa --min 20 --max 90 --funding 16 --lgd 0.25 --rmax "30,90" --pd 8 --runs 100
node oraculo.js tasa --min 20 --max 90 --funding 16 --lgd 0.25 --rmax "30,90" --pd 25 --runs 100
node oraculo.js tasa --min 20 --max 90 --funding 16 --lgd 0.25 --rmax "30,90" --pd 30 --runs 100
```

| Morosidad de partida | Sin fondo: utilidad por postulante | Con fondo: utilidad por postulante |
|---|---|---|
| 8% | S/ 883.07 | S/ 974.99 |
| 20% | S/ 234.89 | no se corre |
| 25% | S/ 23.34 | S/ 369.64 |
| 30% | S/ 0.00, no rentable | S/ 237.83 |

**Respuesta:** sin el fondo, subir la tasa no arregla nada: con 30% ninguna rinde y el simulador muestra 90% con cero aceptación, que equivale a no prestar. Con el fondo conviene incluso en tiempos normales y en la crisis sigue siendo rentable. Antes de firmar hay que revisar cuánto cubre en la práctica y en qué plazo paga.

## Caso 11. La promo de Diego

```
node motor/prezzio/src/cli.js 30 --wtp 20,50 --cost 12 --fixed-cost 8000 --market-size 1000 --runs 100 --seed 1 --lang es
node motor/prezzio/src/cli.js 21 --wtp 20,50 --cost 12 --fixed-cost 8000 --market-size 1000 --runs 100 --seed 1 --lang es
```

| Precio | Compradores | Ganancia neta del mes |
|---|---|---|
| S/ 30 | 656 | S/ 3 814 |
| S/ 21 | 966 | S/ 697 |

Con la promo cada pizza deja S/ 9 en vez de S/ 18. Para ganar lo mismo necesita (8 000 + 3 814) / 9 = 1 313 compradores.

**Giro:** no. Su mercado son 1 000. El modelo no cuenta que alguien compre más de una vez ni clientes nuevos que lleguen por la promo: eso habría que probarlo.

## Caso 12. El sistema de Sofía

```
node motor/prezzio/src/cli.js sweep 20 80 --step 5 --wtp 30,90 --cost 8 --fixed-cost 4000 --market-size 300 --runs 100 --seed 1 --lang es
node motor/prezzio/src/cli.js sweep 20 80 --step 5 --wtp 30,90 --cost 8 --fixed-cost 4000 --market-size 300 --switching-cost 20 --incumbent-share 0.7 --runs 100 --seed 1 --lang es
```

| Situación | Mejor precio | Ganancia neta del mes |
|---|---|---|
| Sin barrera | S/ 50 | S/ 4 270 |
| Con barrera de S/ 20 | S/ 40 | S/ 1 757 |
| Con ayuda (barrera de S/ 5) | S/ 50 | S/ 3 602 |

**Giro:** sí. Con la ayuda quedan 3 602 − 1 000 = S/ 2 602, más que los S/ 1 757 sin ella. El simulador suma la barrera al precio que ve el cliente; en la realidad la molestia es de una sola vez y no todos la sienten igual.

```
node motor/prezzio/src/cli.js sweep 20 80 --step 5 --wtp 30,90 --cost 8 --fixed-cost 4000 --market-size 300 --switching-cost 5 --incumbent-share 0.7 --runs 100 --seed 1 --lang es
```

## Caso 13. El gimnasio de Andrea

```
node motor/prezzio/src/cli.js impact 90 --features "Maquinas" --feature-weights "Horario amplio=2,Clases grupales=2" --config casos/gimnasio-andrea.json --seed 1 --lang es
```

| Se agrega | Compradores de más, en puntos |
|---|---|
| Horario amplio | +37 |
| Clases grupales | +15 |
| Entrenador | 0 |

Los deportistas piden entrenador, pero ya compran: agregarlo no suma a nadie. Las filas "Feature A" a "Feature E" del reporte son relleno del simulador.

**Giro:**

```
node motor/prezzio/src/cli.js sweep 60 140 --step 10 --features "Maquinas,Horario amplio" --feature-weights "Horario amplio=2,Clases grupales=2" --config casos/gimnasio-andrea.json --cost 20 --fixed-cost 5500 --market-size 200 --runs 100 --seed 1 --lang es
```

Repite cambiando la función y el gasto fijo.

| Opción | Mejor precio | Ganancia neta del mes |
|---|---|---|
| Horario amplio | S/ 100 | S/ 2 484 |
| Clases grupales | S/ 100 | S/ 709 |
| Entrenador | S/ 110 | pierde S/ 698 |

El horario amplio sigue ganando aunque cuesta más. Lo que necesita cada grupo y cuánto le importa son supuestos: hay que preguntarlo.

## Caso 14. El café de Yolanda

```
node motor/prezzio/src/cli.js sweep 24 56 --step 4 --wtp 30,60 --cost 16 --fixed-cost 3000 --market-size 500 --runs 100 --seed 1 --lang es
node motor/prezzio/src/cli.js sweep 24 56 --step 4 --wtp-grid "30,60;24,48;20,40" --cost 16 --fixed-cost 3000 --market-size 500 --runs 100 --seed 1 --lang es
```

| Si pagan entre | Mejor precio |
|---|---|
| S/ 30 y 60 | S/ 36 (gana S/ 5 017 al mes) |
| S/ 24 y 48 | S/ 32 |
| S/ 20 y 40 | S/ 28 |

S/ 32 es la apuesta prudente: en los tres rangos queda como máximo S/ 1.05 por cliente posible debajo del mejor precio.

**Giro:**

```
node motor/prezzio/src/cli.js check 42 --buyers 14 --total 60 --wtp 30,60 --seed 1 --lang es
node motor/prezzio/src/cli.js learn 24 56 --step 4 --wtp 30,60 --observed "42:14/60" --cost 16 --fixed-cost 3000 --market-size 500 --runs 100 --seed 1 --lang es
```

Con su supuesto habrían comprado cerca de 36 de las 60 personas; compraron 14. Lo que pagan parece ser un 21% menos, entre S/ 24 y S/ 48.

| Precio | Ganancia del mes que esperaba | Ganancia corregida |
|---|---|---|
| S/ 32 | S/ 4 491 | S/ 2 310 |
| S/ 36 | S/ 5 017 | S/ 1 950 |

Ahora conviene S/ 32. Se aprende de un solo precio y de menos de 100 personas, y solo se ajusta cuánto pagan: la venta baja también puede deberse a confianza, momento o público equivocado. Falta comprobarlo vendiendo a S/ 32.

## Caso extra. Turnito y sus tres planes

```
node oraculo.js planes --planes casos/planes-turnito.csv --market-size 800 --fixed-cost 6000 --churn 0.08 --cac 90
```

**Resultado:** toman el Básico 95 locales (11.9%), el Pro 320 (40.1%), el Negocio 79 (9.9%) y ninguno 305 (38.1%). Quedan S/ 23 099.73 el primer mes y S/ 113 476.32 en el año.

| Opción | Primer mes | Año | Primer mes si cada plan se valora por separado |
|---|---|---|---|
| Tres planes | S/ 23 099.73 | S/ 113 476.32 | S/ 38 263 |
| Sin Básico | S/ 23 394.12 | S/ 120 557.93 | S/ 38 793 |
| Sin Pro | S/ 24 877.71 | S/ 127 529.77 | S/ 30 575 |
| Sin Negocio | S/ 17 572.53 | S/ 69 788.39 | S/ 20 224 |

**A la fundadora:** quitar el Básico cambia poco (S/ 294 más al mes). La mayoría de sus clientes no pasa al Pro: deja de comprar. Con una diferencia tan pequeña no hay razón firme para eliminarlo.

El plan que más pesa es el Negocio. Sobre el Pro la conclusión se invierte: quitarlo parece convenir si los planes se valoran juntos y perjudica si se valoran por separado. Esa decisión no se toma sin preguntar.

**Preguntas posibles:** cuánto pagarían por cada plan, por separado; qué plan elegirían con los tres precios delante; qué harían si no existiera el que eligieron.

**Giro:**

```
node oraculo.js planes --planes casos/planes-turnito-giro.csv --market-size 800 --fixed-cost 6000 --churn 0.08 --cac 90
```

El Básico se queda sin clientes. De los 95, unos 43 pasan al Pro y unos 53 se van. El primer mes sube de S/ 23 099.73 a S/ 23 394.12: cada local que pasa al Pro deja S/ 54 al mes, y en el Básico dejaba S/ 21. Menos clientes no siempre es menos dinero, pero con el resto de supuestos (recomendaciones, ventas futuras de planes mayores) podría serlo, y eso el modelo no lo mira.

Los archivos usan las cifras con la semilla 1 y 100 réplicas. La salida completa está en `salidas/ejercicios/11-turnito.txt`.
