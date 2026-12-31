# Diez casos de negocio

Diez decisiones que aparecen en casi cualquier empresa, contadas como casos, de menor a mayor dificultad. **Las personas, las empresas y sus números son inventados para practicar.** El dinero está en soles.

Los casos no traen el comando. Tu trabajo es leer, separar lo que se sabe de lo que se supone, armar el comando, ejecutarlo y decidir. Cada caso tiene una segunda parte, **el giro**: resuelve la primera antes de leerlo.

| Nivel | Qué se vuelve más difícil | Casos |
|---|---|---|
| 1. Armar los datos | Sumar costos y descartar lo que no sirve | 1. La salsa de Rosa (consumo masivo); 2. La palta de Julio (agro) |
| 2. Comparar escenarios | Correr dos versiones y elegir | 3. La lavandería de Nora (servicios); 4. La quesería de Elena (agro) |
| 3. Dudar de los datos | Detectar errores y evaluar una inversión | 5. Los chifles de tu socio (consumo masivo); 6. Las rejas de Víctor (metalmecánica) |
| 4. Combinar herramientas | Varios comandos y una disyuntiva | 7. Los soportes de Carmen (metalmecánica); 8. El plan de Raúl (servicios) |
| 5. Integrar | Riesgo, precio y una condición nueva | 9 y 10. La financiera de Patricia (finanzas) |

## Cómo resolver cada caso

Antes de tocar el teclado, llena esta hoja. En los giros, vuelve a llenar los puntos 6 a 8:

1. **La decisión.** ¿Qué tiene que decidir esta persona, en una frase?
2. **Variables de decisión.** ¿Qué puede elegir?
3. **Datos.** ¿Qué sabe con certeza? Suma los costos que vengan sueltos y descarta lo que no cambia la decisión.
4. **Supuestos.** ¿Qué cree, pero no ha comprobado?
5. **Meta.** ¿Cómo sabrá si el resultado le sirve?
6. **Predicción.** ¿Qué resultado esperas?
7. **Comando.** Ármalo con la guía de abajo y ejecútalo.
8. **Respuesta.** ¿Qué le dirías y qué supuesto comprobarías primero?

## Guía de comandos

Todos empiezan con `node oraculo.js` (si instalaste con npm, con `oraculo`) seguido del comando y sus opciones. Ejecútalos desde la carpeta donde está `oraculo.js`.

| Comando | Para qué sirve |
|---|---|
| `precio` | Probar precios de un producto o servicio |
| `aprender` | Corregir lo que suponías con ventas o cotizaciones reales |
| `tasa` | Probar tasas de un préstamo |

### Opciones de `precio`

| Opción | Qué le indicas |
|---|---|
| `--min`, `--max` | El precio más bajo y el más alto que quieres probar |
| `--wtp "A,B"` | Entre cuánto y cuánto crees que pagarían |
| `--wtp-file ARCHIVO` | Respuestas reales, una por línea. Reemplaza a `--wtp` |
| `--cost` | Cuánto cuesta cada unidad |
| `--fixed-cost` | El gasto fijo del mes. Si usas `--churn`, la cifra del plazo lo resta una sola vez |
| `--market-size` | Cuántos clientes potenciales hay. Cada uno compra como máximo una unidad |
| `--umbral utilidad-minima=N` | Tu meta: utilidad mínima por cliente potencial, compre o no |
| `--sensibilidad` | Muestra qué supuesto mueve más la utilidad |
| `--grafico` | En `precio`, `tasa` y `planes` muestra primero la gran foto y sus gráficos; con `--detalle`, todo. Sirve en `precio`, `tasa`, `aprender` y `planes`; los que necesitan un dato que no diste, lo dicen |
| `--colchon-min`, `--recuperar-en`, `--perdida-max` | Tus criterios, en `precio` y `planes`, junto con `--grafico`: cuánto puedes vender de menos sin perder (%), en cuántos meses quieres recuperar el dinero y cuántos clientes aceptas perder (%) |
| `--cruce "wtp,cost"` | Mueve dos supuestos a la vez |
| `--churn` | Fracción de clientes que se va cada mes (0.10 es 10%) |
| `--cac` | Cuánto cuesta conseguir cada cliente |
| `--horizon` | Cuántos meses quieres mirar |

### Opciones de `aprender`

Usa `--min`, `--max`, `--wtp`, `--cost` y además:

| Opción | Qué le indicas |
|---|---|
| `--cotizaciones ARCHIVO` | Cotizaciones ganadas y perdidas |
| `--step` | De cuánto en cuánto quieres ver los precios |

### Opciones de `tasa`

| Opción | Qué le indicas |
|---|---|
| `--min`, `--max` | La tasa anual más baja y la más alta que quieres probar, en % |
| `--funding` | Cuánto te cuesta el dinero al año, en % |
| `--lgd` | Fracción que pierdes si no te pagan (0.40 es 40%) |
| `--rmax "A,B"` | Entre qué tasas máximas aceptan los solicitantes, en % |
| `--pd` | Morosidad de partida en %, la que se observaría cobrando 30% |

Agrega siempre `--runs 100` en `precio` y `tasa` para comparar tus resultados con las soluciones. Escribe entre comillas los valores que llevan coma.

## Cómo leer el resultado

El reporte es largo. No hace falta leerlo entero: busca estas líneas, en este orden.

### De `precio`

| Línea del reporte | Qué significa |
|---|---|
| Supuestos de negocio | Lo que tú le diste. Revísalo primero: un dato mal escrito cambia todo |
| Precio que maximiza utilidad | El precio que más deja. No es el mismo que el que maximiza el ingreso |
| Utilidad esperada por cliente | Promedio por cliente potencial, compre o no |
| Meseta de utilidad | Precios que dejan casi lo mismo. Puedes elegir cualquiera de ese tramo por otras razones |
| Utilidad neta esperada | Lo que queda al mes después del gasto fijo. Aparece si das `--fixed-cost` y `--market-size` |
| Punto de equilibrio | Cuántas unidades tienes que vender para no perder |
| El precio óptimo es el mejor punto en N% de las réplicas | Si el número es bajo, otros precios cercanos ganan casi igual de seguido: no defiendas el precio hasta el céntimo |
| Sensibilidad | El supuesto con mayor efecto es el que conviene comprobar primero |
| Cruce | Cada celda es un escenario; el asterisco marca los que no cumplen tu meta |

### De `aprender`

| Línea del reporte | Qué significa |
|---|---|
| Qué aprendió el modelo | Cuánto cambió lo que suponías al ver datos reales |
| Intervalo | El rango en el que puede estar el valor. Mientras más ancho, menos sabes |
| Mejor | En qué parte de los casos posibles gana ese precio |
| Advertencias | Léelas siempre: con pocas cotizaciones pesa más tu suposición que los datos |

### De `tasa`

| Línea del reporte | Qué significa |
|---|---|
| Aceptación (take-up) | Qué parte de los solicitantes acepta esa tasa |
| PD efectiva | La morosidad entre quienes sí aceptan. Sube con la tasa |
| Utilidad por postulante | Interés menos fondeo, pérdida y costo operativo |
| Parámetros del modelo | Supuestos que puso el simulador porque tú no los diste. No son datos tuyos |

El bloque "Contexto de mercado real" es informativo: no cambia ningún resultado.

Las réplicas miden cuánto varía la simulación, no si tus supuestos son ciertos. Eso solo se sabe preguntando o vendiendo.

# Nivel 1. Armar los datos

## Caso 1. La salsa de Rosa

Rosa lleva años preparando salsa de ají para su familia. En las reuniones siempre le piden un frasco para llevar, y este año decidió venderla. Ya gastó S/ 900 en probar recetas, envases y etiquetas hasta dar con los que quería.

Hizo sus cuentas. Por cada frasco gasta S/ 2.80 en ingredientes, S/ 1.20 en el envase de vidrio y S/ 0.50 en la etiqueta. Cada mes, venda o no venda, tendrá que pagar S/ 2 400 de alquiler de una cocina autorizada y S/ 600 de permisos.

En los mercados y ferias a los que puede llegar calcula que hay 1 500 personas que podrían comprarle un frasco al mes. Mirando otros puestos, cree que pagarían entre S/ 7 y S/ 15. Quiere probar precios desde S/ 6 hasta S/ 16.

Su hermano, que vende ropa, le insiste: "Pon el precio con el que vendas más soles. Lo demás se acomoda solo". Su madre opina que además debe subir el precio para recuperar los S/ 900.

**Entrega:**

1. El costo por frasco y el gasto fijo, con lo que incluiste y lo que dejaste fuera.
2. El precio que recomiendas y cuánto ganaría en el mes.
3. Una respuesta de dos líneas para el hermano y otra para la madre.

**El giro.** Rosa te pregunta: "¿Cuántos frascos tengo que vender solo para no perder?". Búscalo en tu resultado y dile qué tan lejos está de esa cifra.

## Caso 2. La palta de Julio

Julio acopia palta y la entrega en cajas de 4 kg a restaurantes y juguerías. En cada caja van S/ 13 de fruta, S/ 1 de la caja misma y S/ 2 de flete. Paga S/ 1 500 al mes por el almacén y S/ 1 000 por la camioneta.

Tiene a la vista 500 negocios que podrían comprarle una caja al mes. Cree que pagarían entre S/ 20 y S/ 34, y quiere probar precios de S/ 18 a S/ 36. No busca hacerse rico este año: se conforma con que las ventas cubran el gasto fijo.

**Entrega:**

1. El costo por caja y la meta por cliente potencial que necesita para cubrir el gasto fijo.
2. El precio que recomiendas y si cumple la meta.

**El giro.** Los productores avisan que la próxima campaña la caja podría costarle S/ 17 o S/ 18 en total. "Es solo un sol o dos", dice Julio. Averigua hasta qué costo cumple su meta y recomiéndale qué negociar con los productores.

# Nivel 2. Comparar escenarios

## Caso 3. La lavandería de Nora

Nora va a abrir una lavandería que cobra por bolsa de ropa. Lavar y secar una bolsa le cuesta S/ 4 en insumos, S/ 3 en luz y agua y S/ 5 en mano de obra. El local pequeño que tiene apalabrado cuesta S/ 1 800 al mes y en su zona de reparto hay 250 clientes potenciales. Quiere probar precios de S/ 15 a S/ 45.

Su prima le dijo que cobre lo que cobran en el centro. Nora prefirió preguntar en su barrio y anotó las respuestas en `casos/respuestas-lavanderia.csv`. Si tú puedes preguntar a 5 personas o más, reemplaza esos números por los tuyos.

**Entrega:**

1. El precio, la utilidad neta del mes y qué tan holgada queda.
2. Qué tan confiables son las respuestas y a quién más preguntarías.

**El giro.** Le ofrecen un local mayor en una avenida: el gasto fijo sube a S/ 2 400, pero llegaría a 350 clientes potenciales. ¿Cuál alquila? Di también qué tendría que ser cierto para que tu elección funcione.

## Caso 4. La quesería de Elena

Elena vende queso fresco en moldes de 1 kg. Cada molde le cuesta S/ 11 de leche, S/ 1 de envase y S/ 2 de transporte. Su gasto fijo es de S/ 2 000 al mes. Tiene 600 compradores potenciales, cree que pagarían entre S/ 18 y S/ 30 y evalúa precios de S/ 16 a S/ 32. Para que el negocio valga su tiempo, quiere que cada cliente potencial le deje al menos S/ 4.

Dos cosas la preocupan y pueden pasar juntas: que suba el alimento de las vacas y que llegue una marca grande que baje lo que la gente está dispuesta a pagar. Su esposo cree que el peligro es el alimento; su socia, que es la marca.

**Entrega:**

1. El precio de hoy y en qué combinaciones deja de cumplir la meta.
2. Quién tiene razón, el esposo o la socia.

**El giro.** La marca llegó: ahora la gente pagaría entre S/ 16 y S/ 26. Elena puede producir parte del alimento en su terreno y bajar el costo de cada molde a S/ 12.50. Compara seguir igual contra producir el alimento, y di qué preguntarías antes de decidir.

# Nivel 3. Dudar de los datos

## Caso 5. Los chifles de tu socio

Tu socio llega entusiasmado a la reunión: "Ya lo corrí en el simulador. Vamos a ganar S/ 20 800 el primer mes. Hay que firmar el local esta semana". Te muestra lo que hizo:

- Probó precios de S/ 2 a S/ 7 por bolsa.
- Supuso que la gente pagaría entre S/ 3 y S/ 7, porque eso le dijeron sus conocidos.
- Puso un costo de S/ 1.20 por bolsa, que es lo que cuestan el plátano, el aceite y la sal.
- El simulador le dio una utilidad por cliente potencial, y él la multiplicó por 10 000 clientes.

Tú averiguas por tu cuenta. Empacar y repartir cada bolsa cuesta S/ 0.80. El local, los permisos y el sueldo de una persona suman S/ 4 000 al mes. En las tiendas a las que pueden llegar hay 3 000 compradores potenciales. Un sondeo fuera del círculo de conocidos sugiere que pagarían entre S/ 2 y S/ 5.

**Entrega:**

1. Reproduce el número de tu socio.
2. Enumera sus errores y di cuánto infla cada uno el resultado, a tu juicio, antes de correr el caso corregido.
3. Corre el caso corregido y decide si firman el local.

**El giro.** Un distribuidor ofrece llevar los chifles a 8 000 compradores potenciales. Por su comisión, cada bolsa pasaría a costar S/ 2.50. ¿Aceptan? Señala qué riesgo nuevo aparece.

## Caso 6. Las rejas de Víctor

Víctor tiene un taller y quiere ofrecer una reja estándar a medida. Cada una lleva S/ 90 de material y S/ 50 de mano de obra. Su gasto fijo mensual es de S/ 8 000. En su distrito estima 150 clientes potenciales, cree que pagarían entre S/ 180 y S/ 320 y quiere probar de S/ 150 a S/ 350.

Ninguno de sus números está comprobado. Tiene una semana libre: puede encuestar vecinos sobre el precio o cronometrar la fabricación para afinar el costo. No le alcanza para las dos.

**Entrega:**

1. El precio y la utilidad neta del mes.
2. Cuál de las dos tareas haría primero y por qué.

**El giro.** Un proveedor le ofrece una soldadora nueva. Su gasto fijo subiría a S/ 9 500 al mes y el costo de cada reja bajaría a S/ 120. ¿La toma? Antes de responder, di con cuántos clientes potenciales dejaría de convenirle, o cómo lo averiguarías.

# Nivel 4. Combinar herramientas

## Caso 7. Los soportes de Carmen

Carmen dirige una metalmecánica que cotiza lotes de soportes a constructoras. Cada lote le cuesta S/ 260. Siempre ha creído que sus clientes pagan entre S/ 350 y S/ 550, y considera precios de S/ 300 a S/ 600.

Su jefe de ventas asegura que pierden cotizaciones "por el plazo, no por el precio". Carmen guardó el resultado de las últimas 14 en `casos/cotizaciones-soportes.csv` y nunca las ha revisado juntas.

Quiere saber qué precio habría elegido con lo que creía y cuál elegiría tomando en cuenta las cotizaciones, mirando los precios de S/ 10 en S/ 10.

**Entrega:**

1. Los dos precios y cuánto se equivocaba.
2. Qué tan seguro estás de la nueva recomendación.
3. Si las cotizaciones le dan la razón al jefe de ventas, y qué dato faltaría para saberlo.

**El giro.** El acero sube y cada lote pasa a costar S/ 290. ¿Cuánto del alza traslada al precio?

## Caso 8. El plan de mantenimiento de Raúl

Raúl instala equipos de aire acondicionado y quiere lanzar un plan mensual de mantenimiento. Atender a cada cliente le cuesta S/ 45 al mes y conseguirlo, entre visitas y publicidad, S/ 120 una sola vez. Para lanzar el plan tiene que gastar S/ 4 000 una sola vez. Ve 150 clientes potenciales, cree que pagarían entre S/ 70 y S/ 180 al mes y prueba precios de S/ 60 a S/ 160. Quiere mirar un año.

Raúl confía en perder apenas el 5% de sus clientes cada mes. Su contadora le advierte que en ese rubro se va el 15%.

**Entrega:**

1. Cuánto vale un cliente en cada escenario y qué precio conviene.
2. Cuánto cambia el resultado del año entre uno y otro.

**El giro.** La contadora propone un programa de retención: visitas de cortesía y atención en el día. Atender a cada cliente pasaría a costar S/ 55, y así sí llegaría al 5%. Sin el programa se quedaría en 15%. ¿Lo implementa? Explica por qué el primer mes y el año cuentan historias distintas.

# Nivel 5. Integrar

## Caso 9. La financiera de Patricia

Patricia dirige una financiera que presta a bodegas. El dinero que presta le cuesta 14% al año. Cuando una bodega no paga, recupera solo la mitad. Sus solicitantes aceptan tasas máximas que van de 30% a 90%, y su historial muestra una morosidad de 8% cuando cobra 30%. Evalúa tasas de 20% a 90%.

El caso no lo dice todo. Para calcular en soles, el simulador pone supuestos propios, entre ellos un préstamo de S/ 5 000 a 24 meses y un costo operativo de S/ 80 por préstamo. Búscalos en "Parámetros del modelo" y di cuál cambiarías si esta fuera tu financiera.

El gerente comercial propone: "Cobremos lo más alto posible, así ganamos más por cada préstamo". La jefa de riesgos responde: "Si cobramos mucho, solo aceptan los que no van a pagar".

**Entrega:**

1. La tasa que recomiendas, qué parte de los solicitantes la aceptaría y qué pasa con la morosidad.
2. Cuál de los dos tiene razón, con las cifras del resultado.

**El giro.** Patricia pregunta cuánto del interés que cobra por postulante se va en fondeo, cuánto en préstamos no pagados y cuánto en costo operativo, y cuál atacarías primero.

## Caso 10. Cuando las bodegas dejan de pagar

Seis meses después, la economía del barrio empeora. Patricia quiere saber qué pasaría si la morosidad de partida, la de cobrar 30%, ya no fuera 8% sino 20%, 25% o 30%. Todo lo demás sigue como en el caso 9. El gerente comercial insiste: "Si hay más morosidad, subimos la tasa y listo".

**Entrega:**

1. A partir de qué escenario dejarías de prestar y qué le respondes al gerente.

**El giro.** Un fondo de garantía ofrece cubrir parte de los préstamos impagos: la pérdida bajaría de 50% a 25%. A cambio, el dinero pasaría a costar 16% en vez de 14%. ¿Conviene entrar en tiempos normales? ¿Y con la crisis?

**Informe final.** Escribe media página para el directorio con: la tasa que propones, si entran al fondo, el indicador que vigilarán cada mes, el nivel en que dejarán de prestar y el supuesto que más dudas te genera.

# Caso extra. Varios planes a la vez

## Turnito y sus tres planes

Turnito es una app de citas y recordatorios para peluquerías y barberías. Cobra al mes por local y ofrece tres planes:

| Plan | Incluye | Precio | Cuesta atender cada local | Cree que los locales lo valoran |
|---|---|---|---|---|
| Básico | Agenda | S/ 29 | S/ 8 | entre S/ 10 y S/ 60 |
| Pro | Agenda y recordatorios | S/ 69 | S/ 15 | entre S/ 20 y S/ 130 |
| Negocio | Varios locales y reportes | S/ 169 | S/ 45 | entre S/ 30 y S/ 240 |

Hay 800 locales que podrían contratar. El gasto fijo es de S/ 6 000 al mes, cada mes se va el 8% de los clientes y conseguir cada uno cuesta S/ 90. Quiere mirar un año.

La fundadora duda: "El Básico nos quita clientes del Pro. Eliminémoslo".

Los planes ya están escritos en `casos/planes-turnito.csv` (columnas `plan,precio,costo,valor_min,valor_max`; los decimales van con punto). El comando es nuevo:

| Opción de `planes` | Qué le indicas |
|---|---|
| `--planes ARCHIVO` | Entre 2 y 5 planes |
| `--market-size` | Cuántos clientes potenciales hay |
| `--fixed-cost` | El gasto fijo de cada mes. Aquí sí se resta todos los meses |
| `--churn`, `--cac`, `--horizon` | Igual que en `precio` |

Cada cliente simulado toma el plan donde más le sobra (lo que lo valora menos el precio), o ninguno. El modelo supone que quien valora mucho un plan también valora mucho los otros.

**Entrega:**

1. Cuántos locales toman cada plan, cuántos ninguno y cuánto queda el primer mes y en el año.
2. Tu respuesta a la fundadora: ¿elimina el Básico?
3. Qué plan cambiaría más el resultado si se quitara, y si tu conclusión se mantiene cuando cada plan se valora por separado.
4. Qué preguntarías a diez peluquerías antes de decidir.

**El giro.** Un competidor lanza una agenda gratis y lo que valoran el Básico cae a entre S/ 0 y S/ 35 (`casos/planes-turnito-giro.csv`). ¿Qué pasa con los clientes del Básico? ¿Ganas más o menos que antes? Explica cómo se puede perder clientes y no perder dinero.

## Casos extra: descuento, barrera de cambio y funciones

Tres decisiones más. Las personas, las empresas y sus números son inventados. Los casos 12 y 13 usan el motor `prezzio` que viene en el kit: ejecútalos desde la carpeta donde está `oraculo.js`.

### Caso 11. La promo de Diego

Diego vende pizzas a S/ 30. Cada una le cuesta S/ 12 y tiene S/ 8 000 de gasto fijo al mes. Calcula que hay 1 000 clientes posibles y que pagarían entre S/ 20 y S/ 50. Su primo le propone 30% de descuento todo el mes: "Vas a vender muchísimo".

**Entrega:** compara la ganancia del mes a S/ 30 y a S/ 21, y dile cuántas pizzas tendría que vender con la promo para ganar lo mismo que sin ella.

**El giro.** ¿Puede vender tantas?

Guía: `node motor/prezzio/src/cli.js 30 --wtp 20,50 --cost 12 --fixed-cost 8000 --market-size 1000 --runs 100 --seed 1 --lang es`

### Caso 12. El sistema de Sofía

Sofía vende un sistema de inventario para bodegas, por mes. Cada cliente le cuesta S/ 8, su gasto fijo es S/ 4 000 y hay 300 bodegas. Cree que pagarían entre S/ 30 y S/ 90. El 70% hoy usa un cuaderno: cambiarse es volver a anotar todos los productos y aprender algo nuevo, y ella supone que esa molestia pesa como S/ 20 más en el precio.

**Entrega:** el mejor precio y la ganancia sin esa barrera y con ella.

**El giro.** Si ayuda a cargar los productos, la molestia baja a S/ 5, pero le cuesta S/ 1 000 más al mes. ¿Lo hace?

Guía: `node motor/prezzio/src/cli.js sweep 20 80 --step 5 --wtp 30,90 --cost 8 --fixed-cost 4000 --market-size 300 --switching-cost 20 --incumbent-share 0.7 --runs 100 --seed 1 --lang es`

### Caso 13. El gimnasio de Andrea

Andrea tiene un gimnasio con máquinas y va a agregar una sola cosa: horario amplio, clases grupales o entrenador. Los que más piden son los deportistas, y piden entrenador. Hay 200 clientes posibles, cada uno le cuesta S/ 20 y el gasto fijo actual es S/ 3 000. Sus supuestos sobre los tres grupos están en `casos/gimnasio-andrea.json`.

**Entrega:** qué función suma más compradores a S/ 90.

**El giro.** El horario amplio sube el gasto fijo a S/ 5 500, las clases a S/ 4 000 y el entrenador a S/ 3 800. ¿Cambia tu elección?

Guía: `node motor/prezzio/src/cli.js impact 90 --features "Maquinas" --feature-weights "Horario amplio=2,Clases grupales=2" --config casos/gimnasio-andrea.json --seed 1 --lang es`

### Caso 14. El café de Yolanda

Yolanda tuesta café y vende la bolsa de 250 g. Cada bolsa le cuesta S/ 16, su gasto fijo es S/ 3 000 al mes y calcula 500 clientes posibles. Cree que pagarían entre S/ 30 y S/ 60.

**Entrega:** el mejor precio con ese supuesto, y el precio que aguanta si en realidad pagan entre S/ 24 y S/ 48 o entre S/ 20 y S/ 40.

**El giro.** Ofrece la bolsa a S/ 42 a 60 personas y compran 14. ¿Cuál es el precio ahora?

Guía: `node motor/prezzio/src/cli.js sweep 24 56 --step 4 --wtp-grid "30,60;24,48;20,40" --cost 16 --fixed-cost 3000 --market-size 500 --runs 100 --seed 1 --lang es`

## Variante: con respuestas de una encuesta

Después de resolver un caso con tu rango (`--wtp`), repítelo con respuestas sueltas (`--wtp-file`) y compara. Los archivos son **sintéticos**: 40 montos inventados por computadora dentro del rango de cada caso. No son encuestas reales, y sus resultados no coinciden con `SOLUCIONES.md`.

| Caso | Comando |
|---|---|
| 1. Salsa de Rosa | `node oraculo.js precio --min 6 --max 16 --cost 4.5 --fixed-cost 3000 --market-size 1500 --wtp-file casos/encuesta-sintetica-salsa.csv --runs 100` |
| 2. Palta de Julio | `node oraculo.js precio --min 18 --max 36 --cost 16 --fixed-cost 2500 --market-size 500 --wtp-file casos/encuesta-sintetica-palta.csv --runs 100` |
| 4. Quesería de Elena | `node oraculo.js precio --min 16 --max 32 --cost 14 --fixed-cost 2000 --market-size 600 --wtp-file casos/encuesta-sintetica-queso.csv --runs 100` |
| 4. Quesería, con la marca grande | `node oraculo.js precio --min 16 --max 32 --cost 14 --fixed-cost 2000 --market-size 600 --wtp-file casos/encuesta-sintetica-queso-marca.csv --runs 100` |
| 5. Chifles, solo conocidos | `node oraculo.js precio --min 2 --max 7 --cost 2 --fixed-cost 4000 --market-size 3000 --wtp-file casos/encuesta-sintetica-chifles-conocidos.csv --runs 100` |
| 5. Chifles, fuera del círculo | `node oraculo.js precio --min 2 --max 7 --cost 2 --fixed-cost 4000 --market-size 3000 --wtp-file casos/encuesta-sintetica-chifles.csv --runs 100` |
| 6. Rejas de Víctor | `node oraculo.js precio --min 150 --max 350 --cost 140 --fixed-cost 8000 --market-size 150 --wtp-file casos/encuesta-sintetica-rejas.csv --runs 100` |
| 8. Plan de Raúl | `node oraculo.js precio --min 60 --max 160 --cost 45 --fixed-cost 4000 --market-size 150 --churn 0.05 --cac 120 --wtp-file casos/encuesta-sintetica-plan.csv --runs 100` |

En el caso 5, compara las dos encuestas de chifles: con la de conocidos parece buen negocio y con la otra se pierde plata.

Los casos 3 y 7 ya traen su archivo. Los casos 9 y 10 usan `tasa`, que no lee archivos. Con `--wtp-file` no se pueden usar `--sensibilidad`, `--cruce` ni `--escenarios`.

## Tu propio negocio

Escribe tu caso como los de arriba, en un párrafo. Llena la hoja de ocho puntos, arma el comando y ejecútalo. Después responde:

| Pregunta | Tu respuesta |
|---|---|
| ¿Seguirías adelante, no seguirías o todavía no? | |
| ¿Qué supuesto te genera más duda? | |
| ¿Cuál es la prueba más barata para comprobarlo? | |
| ¿Qué resultado de esa prueba te haría desistir? | |
