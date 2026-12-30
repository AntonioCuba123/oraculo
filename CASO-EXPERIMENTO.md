# Caso: la granola de Lucía

Del supuesto a la decisión, paso a paso. **La persona, sus números y los resultados de la prueba son inventados.** El dinero está en soles.

Lucía quiere vender bolsas de granola por suscripción mensual. Antes de comprar el horno tiene que decidir: **¿lanzo, y a qué precio?**

## 1. Separar

| Lo que sabe | Lo que supone |
|---|---|
| Cada bolsa le cuesta S/ 8 (insumos, empaque y reparto, con cotizaciones) | La gente pagaría entre S/ 12 y S/ 30 |
| El gasto fijo es de S/ 1 500 al mes | Puede llegar a 300 personas (tiene esos contactos; duda entre 270 y 330) |

## 2. Simular con lo que supone

    node oraculo.js precio --min 12 --max 28 --cost 8 --wtp "12,30" --fixed-cost 1500 --market-size 300 --umbral utilidad-minima=5 --sensibilidad --runs 100

La meta `utilidad-minima=5` es el gasto fijo entre los clientes posibles (1 500 / 300).

- Precio que más deja: S/ 19.20 (compra 58.9%).
- Utilidad neta esperada: S/ 479 al mes.
- Se ve bien. Pero todo depende de supuestos.

## 3. Elegir qué probar

En la sensibilidad, mover 10% lo que pagarían cambia la utilidad S/ 2.28; mover 10% el costo, S/ 0.96. Y el costo lo tiene cotizado; lo que pagarían, no. **Se prueba la disposición a pagar.**

`--sensibilidad` mueve solo la disposición a pagar y el costo, y los dos 10%. El comando `experimento` usa la duda de cada supuesto:

    node oraculo.js experimento --tarjeta casos/experimento-granola.json

| Supuesto o dato | Utilidad neta al mes, de un extremo al otro | Diferencia |
|---|---|---|
| Lo que pagarían (S/ 10-25 a 14-34) | de -76 a 995 | S/ 1 071 |
| Clientes posibles (270 a 330) | de 281 a 677 | S/ 396 |
| Costo (S/ 7.50 a 9) | de 573 a 312 | S/ 261 |

Ese mismo comando recorre los pasos 4 a 7 de este caso. Si Lucía dudara entre 200 y 400 clientes, ese supuesto pasaría al primer lugar: el orden depende de la duda que declaras.

## 4. Llenar la tarjeta antes de probar

> **Creo que** al menos 46% pagaría S/ 19.
> **Lo pruebo con** 120 personas que no conozco: una preventa con adelanto, 60 ven S/ 19 y 60 ven S/ 23, repartidas al azar y en la misma semana.
> **Mido** cuántas dejan el adelanto.
> **Sigo si** pagan al menos 28 de 60 a S/ 19; si no, no lanzo a ese precio.

De dónde sale el 28: a S/ 19 cada bolsa deja S/ 11. Para cubrir S/ 1 500 hacen falta 137 compradores de 300, el 45.7%. En 60 personas son 28.

Si no llegas a producir, devuelve los adelantos.

## 5. Medir

Resultado inventado: **24 de 60** pagaron a S/ 19 (40%) y **12 de 60** a S/ 23 (20%).

24 es menos que 28: **según la regla, no se lanza a S/ 19.**

La muestra no es concluyente: con 60 personas el margen es de unos ±12 puntos, y 40% podría ser en realidad 46%. La regla se escribió para no discutir eso después de ver el dato. Si la decisión es cara, se escribe una tarjeta nueva con más gente.

## 6. Aprender

    node oraculo.js aprender --min 12 --max 28 --cost 8 --wtp "12,30" --step 1 --observado "19:24/60,23:12/60"

- Lo que pagarían baja de S/ 12 a 30 a cerca de **S/ 10.32 a 25.80**.
- El precio que más deja ahora es **S/ 17**, con S/ 5.14 por cliente posible: apenas sobre la meta de 5.

## 7. Volver a simular

    node oraculo.js precio --min 12 --max 28 --cost 8 --wtp "10.32,25.80" --fixed-cost 1500 --market-size 300 --umbral utilidad-minima=5 --runs 100

- Precio: S/ 16.80. Utilidad neta esperada: **S/ 15 al mes**.
- Cubre el gasto fijo en 49% de las réplicas. Es una moneda al aire.
- El reporte dice CUMPLE porque el promedio pasa la meta por poco, y debajo avisa que solo pasa en 49% de las réplicas. No es luz verde.

## El giro: un proveedor más barato

Lucía consigue bajar el costo a S/ 7.

    node oraculo.js precio --min 12 --max 28 --cost 7 --wtp "10.32,25.80" --fixed-cost 1500 --market-size 300 --umbral utilidad-minima=5 --runs 100

Mismo precio, S/ 188 al mes y cubre el gasto fijo en 72% de las réplicas. Mejor, pero con poco colchón.

## La decisión

**Todavía no comprar el horno.** Siguiente tarjeta, antes de invertir: ¿de verdad llega a 300 personas? Y una preventa a S/ 17, que es un precio que aún no se probó.

## Lo que este caso enseña

- La primera simulación salió bien y la prueba mostró que el supuesto era optimista.
- La regla se escribe **antes** de ver el resultado.
- El simulador no confirma nada: dice qué probar. Los que confirman son los clientes que pagan.
