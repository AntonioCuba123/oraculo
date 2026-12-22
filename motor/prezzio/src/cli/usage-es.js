// La ayuda de `prezzio --help` en castellano (con --lang es, PREZZIO_LANG=es o el sistema en español).
// Mismas opciones que usage.js, línea por línea: test/cli-help.test.js revisa que ninguna falte.
const USAGE = `Uso: prezzio <precio> | prezzio <comando> [opciones]

COMANDOS
  prezzio <precio> [tolerancia] [opciones]          Cuántos clientes te compran a ese precio y cuánto ganas
  prezzio sweep <mín> <máx> [--step N] [--runs N]   Prueba un rango de precios y marca el que más gana
  prezzio check <precio> --buyers N --total M       ¿La simulación se parece a lo que de verdad vendiste?
  prezzio impact <precio> --features "A,B"          Qué funcionalidad te suma (o te quita) más compradores
  prezzio learn [mín máx] --observed "49:31/200"    Corrige cuánto pagan tus clientes con tus ventas reales
  prezzio experiment <mín> <máx>                    Cuántas visitas necesitas para encontrar el mejor precio probando
  prezzio practice [n]                              Aprende haciendo: 8 lecciones guiadas con comandos reales
  prezzio help [comando]                            Muestra esta ayuda, o solo lo que usa un comando

EJEMPLOS
  prezzio 49
  prezzio 150 --wtp 100,300        # tus clientes pagarían entre S/ 100 y S/ 300
  prezzio 49 --cost 20             # con un costo de S/ 20 por unidad: muestra la ganancia esperada
  prezzio sweep 20 100 --cost 20   # cómo cambian ventas y ganancia con el precio, y el mejor precio para cada una
  prezzio sweep 4 18 --cost 3 --wtp-grid "6,12;5,15;4,18"   # ¿qué precio aguanta si te equivocaste en cuánto pagan?
  prezzio practice                 # 8 lecciones guiadas con comandos reales

LOS CLIENTES: CUÁNTO PAGARÍAN
  --wtp MÍN,MÁX                      entre cuánto y cuánto pagarían tus clientes (por defecto 30,80)
  --wtp-file ARCHIVO.csv             respuestas reales de cuánto pagarían (un número por línea, o una columna de un CSV)
  --wtp-col NOMBRE|N                 qué columna del CSV tiene esas respuestas (por nombre, o por número contando desde 1)
  --smooth                           suaviza las respuestas reales (ayuda cuando son pocas)
  --distribution uniform|lognormal|segmented   cómo se reparten esos montos entre tus clientes (por defecto: uniform, parejo)
  --wtp-grid "MÍN,MÁX;MÍN,MÁX;..."   (sweep) repite la prueba con varios rangos y busca el precio que aguanta en todos
  --survey gabor-granger|van-westendorp   (con --wtp-file) el archivo es una encuesta de precios, no una lista de montos

TU NEGOCIO
  --cost N                           costo por unidad vendida: muestra la ganancia esperada
  --fixed-cost N                     costo fijo de lanzar u operar: suma cuántas unidades necesitas vender para no perder
  --market-size N                    clientes posibles en tu mercado: suma compradores esperados y ganancia neta
  --churn R                          parte de tus clientes que se va cada mes (0-1): activa el valor de cada cliente en el tiempo (LTV) y el repago
  --churn-slope K                    la fuga depende del precio: suma K a la fuga mensual por cada +100% de precio sobre --churn-ref-price (0.015 = 1.5 puntos; requiere --churn)
  --churn-ref-price P                precio al que mediste --churn (va con --churn-slope)
  --horizon MESES                    meses que se cuentan en el valor de cada cliente (por defecto 12; requiere --churn)
  --discount R                       tasa mensual para traer a hoy el valor de cada cliente (por defecto 0; requiere --churn)
  --cac N                            lo que te cuesta conseguir cada comprador: suma LTV/CAC y en cuántos meses lo recuperas (requiere --churn)

CORRIDA Y RESULTADOS
  --seed N                           semilla: con el mismo número sale el mismo resultado
  --runs N                           corridas: con N > 1 muestra P10/P50/P90, el caso malo, el típico y el bueno (por defecto: 1; en sweep: 100)
  --agents N                         clientes simulados por grupo (por defecto: 30; más clientes = resultado más estable, pero más lento)
  --config ARCHIVO.json              lee opciones (segmentos de mercado, temporadas) de un archivo JSON; lo que escribas en el comando manda
  --format table|json|csv            formato del resultado (por defecto: table)
  --json                             igual que --format json
  --per-run                          sweep con --json: agrega el resultado de cada corrida por precio (perRun), para calcular probabilidades entre corridas
  -q, --quiet                        oculta las líneas "Tip:" (los errores y avisos se siguen mostrando)
  --lang es|en                       idioma de la ayuda, los resultados, los errores y las lecciones (por defecto, el de tu sistema; también PREZZIO_LANG=es)

  --no-color                         texto simple, sin verde (también: NO_COLOR=1; ya sale simple al guardarlo en un archivo o con --format json/csv)
  --version                          muestra la versión y termina

LO QUE INCLUYE TU PRODUCTO
  --features "Feature A,Feature B"   lo que ofreces (si no lo pones, solo se evalúa el precio)
  --feature-weights "Feature A=3,Feature B=1"   cuánto le importa cada una al cliente (por defecto 1 cada una); cuenta en cuánto de lo que busca le cubres
  --must-have "Feature A,Feature B"   imprescindibles: quien necesita una que no ofreces no compra nunca (requiere --features)
  --tolerance-pct N                  margen de duda, en % sobre lo que pagaría cada cliente (15 = duda hasta un 15% más caro); reemplaza [tolerancia]
  --wtp-by-coverage                  tu producto vale según cuánto de lo que necesita le cubres: cubrir la mitad vale la mitad (requiere --features)

COMPETENCIA
  --switching-cost N                 lo que le cuesta pasarse a tu producto a quien hoy usa otra opción (se suma al precio que ve)
  --incumbent-share S                parte (0-1) de clientes que hoy usa otra opción (por defecto 1 si pones --switching-cost)
  --incumbent-price N                lo que deja de pagar por la otra opción si se cambia (baja el precio que ve)
  --current-price N                  tu precio de hoy: el rival reacciona a tu cambio desde ahí (por defecto: cuts)
  --rival-reaction R                 ignore (no reacciona) | cuts[:K] (solo sigue tus bajas) | follow:K (sigue tus subidas y bajas, K veces) | match (te iguala); varias separadas con ; para compararlas en sweep
  --rival-floor N                    el rival nunca baja de N (requiere --incumbent-price)

PARA UN SOLO COMANDO
  --buyers N --total M   (check) tu resultado real a <precio>: N compraron de M a quienes se les ofreció
  --observed "P:COMPRAS/TOTAL,..."   (learn) tus resultados reales: al precio P, compraron COMPRAS de TOTAL personas
  --prior-sd S                       (learn) qué tan inseguro estás de tu supuesto de cuánto pagan (desviación estándar de su logaritmo; por defecto 0.5)
  --visitors N                       (experiment) personas que ven un solo precio cada una (por defecto 2000)
  --strategies a,b                   (experiment) formas de probar precios: thompson, epsilon-greedy, ab-test (por defecto: las tres)
  --epsilon E  --test-share S        (experiment) parte al azar en epsilon-greedy (0.1); parte de las visitas en la fase de prueba A/B (0.25)

MÁS EJEMPLOS
  prezzio 49 20
  prezzio 49 --features "Feature A,Feature B" --seed 42
  prezzio 49 --features "Feature A,Feature B" --must-have "Feature A" --feature-weights "Feature B=3"   # pesa cuánto importa cada funcionalidad
  prezzio sweep 5 15 --wtp-file encuesta.csv --cost 3   # usa respuestas reales de una encuesta en vez de un rango supuesto
  prezzio 49 --runs 200 --cost 20 --seed 1            # P10/P50/P90 sobre 200 grupos de clientes simulados
  prezzio 49 --cost 20 --fixed-cost 5000 --market-size 1000   # unidades para no perder y ganancia neta
  prezzio sweep 20 100 --cost 20 --format csv > sweep.csv
  prezzio 49 --distribution lognormal --wtp 20,100    # pocos clientes pagan mucho: --wtp va del percentil 5 al 95
  prezzio survey van-westendorp respuestas.csv        # los precios clave de una encuesta Van Westendorp
  prezzio sweep 20 80 --wtp-file gg.csv --survey gabor-granger --cost 5   # simula a partir de una encuesta Gabor-Granger
  prezzio 29 --cost 6 --churn 0.05 --cac 80 --market-size 5000 --fixed-cost 20000   # suscripción: LTV, repago y ganancia neta a 12 meses
  prezzio 49 --switching-cost 20 --incumbent-share 0.6   # el 60% usa otra opción y cambiarse le cuesta S/ 20
  prezzio learn 30 100 --wtp 30,80 --observed "49:184/200,69:116/200" --cost 10   # ¿qué dicen tus ventas reales de la demanda y del mejor precio?
  prezzio experiment 30 80 --wtp 30,80 --visitors 2000   # compara tres formas de probar precios con visitas reales
  prezzio impact 40 --features "Feature A,Feature B" --wtp 30,80   # ordena cada funcionalidad por los compradores que suma o quita
  prezzio sweep 20 100 --config market.json           # segmentos (sensibles al precio, estándar, premium) desde un archivo
  prezzio --config examples/hotel-seasons.json        # el mejor precio de cada temporada y el mejor precio único del año
  prezzio --config examples/software-rival.json       # el precio que aguanta, reaccione como reaccione el rival

DOCUMENTACIÓN
  Guías y referencia              https://github.com/AntonioCuba123/prezzio#readme
  Reportar un problema            https://github.com/AntonioCuba123/prezzio/issues`;

const CONCISE = `Uso: prezzio <precio> | prezzio <comando> [opciones]

PRUEBA
  prezzio 49 --wtp 30,80            # ¿quién compra a S/ 49 si tus clientes pagarían entre S/ 30 y S/ 80?
  prezzio sweep 20 100 --cost 20    # ¿qué precio te deja más ganancia?
  prezzio-credit 15 70              # ¿qué tasa anual de un préstamo te deja más ganancia?
  prezzio practice                  # 8 lecciones guiadas con comandos reales

Cuánto pagan tus clientes y tus costos son supuestos tuyos: cámbialos por los de tu negocio.

Comandos: {commands}
Todas las opciones: prezzio --help      Un comando: prezzio help sweep
Guías: {docs}`;

const LABELS = { commands: 'COMANDOS', examples: 'EJEMPLOS', more: 'MÁS EJEMPLOS', docs: 'DOCUMENTACIÓN', usage: 'Uso:', options: 'OPCIONES DE ESTE COMANDO', every: 'Todas las opciones: prezzio --help' };

module.exports = { USAGE, CONCISE, LABELS };
