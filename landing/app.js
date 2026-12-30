(function () {
  'use strict';
  // Pega aqui el enlace de registro de Zoom para activar el boton.
  const ZOOM_URL = 'https://us05web.zoom.us/meeting/register/_pbWkLqbRQu0Rhm2XmTzTA';
  const INICIO = Date.parse('2027-01-14T18:00:00-05:00');

  const $ = (id) => document.getElementById(id);
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animar = !quieto && window.gsap;
  const soles = (v) => (v < 0 ? '-' : '') + 'S/ ' + Math.abs(Math.round(v)).toLocaleString('en-US').replace(/,/g, ' ');

  if (ZOOM_URL) { $('zoom').href = ZOOM_URL; $('zoom').hidden = false; $('pronto').hidden = true; }

  const FIN = INICIO + 90 * 60000;
  function cuenta() {
    const ahora = Date.now(), s = Math.max(0, Math.floor((INICIO - ahora) / 1000));
    const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    [['d-dias', d], ['d-horas', h], ['d-min', m], ['d-seg', s % 60]].forEach(([id, v]) => { $(id).textContent = String(v).padStart(2, '0'); });
    if (s > 0) $('cuenta').textContent = 'Faltan ' + d + ' d ' + h + ' h ' + m + ' min';
    else $('cuenta').textContent = $('d-rotulo').textContent = ahora < FIN ? 'En vivo ahora' : 'El webinar ya terminó';
  }
  cuenta(); setInterval(cuenta, 1000);

  // Simulador: la curva de demanda viene de ORACULO (datos.js); el resto es aritmetica.
  const CURVA = window.CURVA;
  const lienzo = $('clientes'), ctx = lienzo.getContext('2d'), grafico = $('grafico');
  const NS = 'http://www.w3.org/2000/svg';
  const barras = CURVA.map(() => grafico.appendChild(document.createElementNS(NS, 'rect')));
  const cero = grafico.appendChild(document.createElementNS(NS, 'line'));
  const visto = { utilidad: 925.87, compran: 208, encendidos: 0, margen: 13, fijo: 2400, mercado: 400 };
  let total = 400;
  // orden fijo y disperso (mulberry32) para que los compradores no formen un bloque
  let semilla = 7;
  const azar = () => { semilla = (semilla + 0x6D2B79F5) | 0; let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const sorteo = Array.from({ length: 800 }, azar);

  const leer = () => ({ precio: +$('precio').value, costo: +$('costo').value, fijo: +$('fijo').value, mercado: +$('mercado').value });
  const neta = (i, e) => CURVA[i][1] * e.mercado * (CURVA[i][0] - e.costo) - e.fijo;

  function puntos() {
    const ancho = lienzo.clientWidth, alto = lienzo.clientHeight, dpr = window.devicePixelRatio || 1;
    if (lienzo.width !== Math.round(ancho * dpr)) { lienzo.width = Math.round(ancho * dpr); lienzo.height = Math.round(alto * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, ancho, alto);
    const cols = Math.ceil(Math.sqrt(total * ancho / alto)), filas = Math.ceil(total / cols);
    const paso = Math.min(ancho / cols, alto / filas), r = paso * 0.32, dx = (ancho - paso * cols) / 2;
    const orden = Array.from({ length: total }, (_, i) => i).sort((a, b) => sorteo[a] - sorteo[b]);
    const umbral = new Array(total).fill(false);
    orden.slice(0, Math.round(visto.encendidos)).forEach((i) => { umbral[i] = true; });
    for (let i = 0; i < total; i++) {
      const si = i < umbral.length && umbral[i];
      ctx.fillStyle = si ? '#fc0c35' : '#2a2a2a';
      ctx.beginPath();
      ctx.arc(dx + (i % cols + 0.5) * paso, (Math.floor(i / cols) + 0.5) * paso, si ? r * 1.15 : r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // El puesto en la calle: un dibujo de 270 x 184 cuadros, atendido por el pulpo.
  const tela = $('puesto'), pt = tela.getContext('2d');
  const ROJO = '#fc0c35', CREMA = '#f6f1e8', GRIS = '#5a5654', ORO = '#e8b33c';
  const PULPO = ['....######....', '..##########..', '.############.', '.##oo####oo##.', '.##o@####o@##.', '.############.', '..##########..', '.##.##..##.##.', '##..##..##..##', '#...#....#...#'];
  const gente = [], monedas = [];
  let reloj = 0, previo = 0, siguiente = 0, turno = 0, andando = false;
  const caja = (x, y, w, h, color) => { pt.fillStyle = color; pt.fillRect(x, y, w, h); };
  const letra = (texto, x, y, color, talla = 9, alinear = 'center') => { pt.fillStyle = color; pt.font = `700 ${talla}px "Plex Mono", monospace`; pt.textAlign = alinear; pt.fillText(texto, x, y); };
  const cuota = () => visto.compran / visto.mercado;

  function persona(p) {
    const x = Math.round(p.x), paso = p.parado > 0 ? 0 : Math.floor(p.x / 4) % 2, color = p.compra ? CREMA : GRIS, y = p.y;
    caja(x - 3, y - 24, 6, 6, color);
    caja(x - 4, y - 17, 8, 10, p.compra && p.parado <= 0 && p.servido ? ROJO : color);
    caja(x - 3 - paso, y - 7, 2, 7, color); caja(x + 1 + paso, y - 7, 2, 7, color);
    if (p.habla) {
      const ancho = p.dice.length * 5 + 6;
      caja(x - ancho / 2, y - 38, ancho, 11, CREMA); caja(x - 1, y - 27, 2, 2, CREMA);
      letra(p.dice, x, y - 30, '#000', 8);
    }
  }

  function escena() {
    const u = visto.utilidad, pierde = u < 0, parte = cuota(), precio = +$('precio').value;
    const k = tela.width / 270;
    pt.setTransform(k, 0, 0, k, 0, 0);
    caja(0, 0, 270, 184, '#000');
    // vereda
    caja(0, 134, 270, 1, ROJO);
    for (let x = -4; x <= 4; x++) { pt.strokeStyle = 'rgba(252,12,53,0.35)'; pt.beginPath(); pt.moveTo(135 + x * 32, 135); pt.lineTo(135 + x * 62, 184); pt.stroke(); }
    // toldo y postes
    caja(62, 26, 3, 108, GRIS); caja(205, 26, 3, 108, GRIS);
    for (let i = 0; i < 10; i++) { caja(55 + i * 16, 24, 16, 14, i % 2 ? CREMA : ROJO); caja(58 + i * 16, 38, 10, 4, i % 2 ? CREMA : ROJO); }
    // pulpo: se pone palido y decaido si pierdes, salta si ganas
    const salto = pierde ? 6 : Math.round(Math.abs(Math.sin(reloj * (2 + parte * 5))) * -4);
    PULPO.forEach((fila, f) => [...fila].forEach((p, col) => {
      if (p !== '.') caja(114 + col * 3, 58 + f * 3 + salto, 3, 3, p === 'o' ? CREMA : p === '@' ? '#000' : pierde ? '#8a1a2c' : ROJO);
    }));
    // mostrador, cartel de precio y caja de monedas
    caja(66, 92, 138, 6, CREMA); caja(70, 98, 130, 36, '#171515');
    caja(76, 102, 52, 26, ROJO); letra('S/ ' + precio, 102, 120, '#000', 15);
    letra('CAJA', 167, 108, GRIS, 7);
    const pila = Math.round(Math.min(1, Math.sqrt(Math.max(0, u) / 6000)) * 10);
    for (let i = 0; i < pila; i++) caja(154 + (i % 2), 130 - i * 2, 26, 1, ORO);
    if (pierde) letra('VACÍA', 167, 126, ROJO, 9);
    // persiana a medio cerrar cuando el mes da perdida
    if (pierde) for (let y = 42; y < 58; y += 4) caja(65, y, 140, 3, '#3a3636');
    const quien = gente.find((p) => p.dice && p.x < 205 && p.x > 60);
    gente.forEach((p) => { p.habla = p === quien; });
    [...gente].sort((a, b) => a.y - b.y).forEach(persona);
    monedas.forEach((m) => { caja(m.x - 2, m.y - 2, 5, 5, ORO); });
    const frase = pierde ? (parte > 0.5 ? 'COLA LLENA, CAJA VACÍA' : 'ESTÁS PERDIENDO PLATA') : parte < 0.25 ? 'CASI NADIE COMPRA' : u < 1500 ? 'SALE, PERO AL RAS' : 'BUENA CHAMBA';
    letra(frase, 135, 15, pierde ? ROJO : CREMA, 11);
  }

  function nuevaPersona(x) {
    // reparto parejo: la fraccion que compra sigue a la cuota de la simulacion
    turno = (turno + 0.618) % 1;
    const compra = turno < cuota(), precio = +$('precio').value;
    const dice = !compra && precio >= 31 && turno > 0.8 ? '¡muy caro!' : compra && precio <= 22 && turno < 0.25 ? '¡regalado!' : '';
    return { x, y: 170 + Math.floor((turno * 37) % 12), compra, dice, parado: 0, servido: false, ritmo: 30 + (turno * 53) % 16 };
  }

  function avanzar(dt) {
    reloj += dt; siguiente -= dt;
    if (siguiente <= 0) { gente.push(nuevaPersona(282)); siguiente = 260 / visto.mercado; }
    for (const p of gente) {
      if (p.parado > 0) { p.parado -= dt; continue; }
      p.x -= p.ritmo * dt;
      if (p.compra && !p.servido && p.x < 135 + (p.ritmo % 40) - 10) { p.servido = true; p.parado = 0.7; monedas.push({ x: p.x, y: p.y - 26, t: 0 }); }
    }
    for (const m of monedas) { m.t += dt * 1.8; m.x += (167 - m.x) * dt * 4; m.y += (112 - m.y) * dt * 4 - Math.cos(m.t * Math.PI) * dt * 40; }
    while (gente.length && gente[0].x < -15) gente.shift();
    for (let i = monedas.length - 1; i >= 0; i--) if (monedas[i].t >= 1) monedas.splice(i, 1);
    gente.sort((a, b) => a.x - b.x);
  }

  function medir() {
    const dpr = window.devicePixelRatio || 1;
    tela.width = Math.round(tela.clientWidth * dpr); tela.height = Math.round(tela.width * 184 / 270);
    escena();
  }
  function cuadro(ahora) {
    if (!andando) return;
    avanzar(Math.min(0.05, (ahora - previo) / 1000)); previo = ahora;
    escena();
    requestAnimationFrame(cuadro);
  }

  function abrirPuesto() {
    for (let x = 40; x < 270; x += 34) gente.push(nuevaPersona(x));
    medir();
    addEventListener('resize', medir);
    document.fonts.ready.then(escena);
    if (quieto) return;
    // solo se anima mientras esta a la vista
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting === andando) return;
      andando = e.isIntersecting;
      if (andando) { previo = performance.now(); requestAnimationFrame(cuadro); }
    }).observe(tela);
  }

  // En pantallas angostas el paisaje va junto a las palancas, para verlo cambiar al moverlas.
  const marco = document.querySelector('.puesto'), sitio = marco.parentNode;
  const angosta = matchMedia('(max-width: 60rem)');
  const ubicar = () => { if (angosta.matches) $('precio').closest('label').before(marco); else sitio.append(marco); };
  angosta.addEventListener('change', ubicar);
  ubicar();

  function textos() {
    $('utilidad').textContent = soles(visto.utilidad);
    $('utilidad').classList.toggle('pierde', visto.utilidad < 0);
    $('compran').textContent = Math.round(visto.compran);
  }

  function actualizar() {
    const e = leer();
    $('o-precio').textContent = soles(e.precio);
    $('o-costo').textContent = soles(e.costo);
    $('o-fijo').textContent = soles(e.fijo);
    $('o-mercado').textContent = e.mercado;
    total = e.mercado;
    const i = CURVA.findIndex((c) => c[0] === e.precio);
    const meta = { margen: e.precio - e.costo, fijo: e.fijo, mercado: e.mercado, utilidad: neta(i, e), compran: CURVA[i][1] * e.mercado, encendidos: Math.round(CURVA[i][1] * e.mercado) };
    if (animar) gsap.to(visto, { ...meta, duration: 0.6, ease: 'power2.out', overwrite: true, onUpdate: () => { textos(); puntos(); } });
    else { Object.assign(visto, meta); textos(); puntos(); }
    // sin animacion hay que redibujar el puesto a mano; quien ya pasaba decide de nuevo
    if (tela.width) { gente.forEach((p, n) => { p.compra = ((n * 0.618) % 1) < CURVA[i][1]; }); if (quieto) requestAnimationFrame(escena); }

    const valores = CURVA.map((c, k) => neta(k, e));
    const max = Math.max(0, ...valores), min = Math.min(0, ...valores), rango = max - min || 1;
    const y0 = 120 * max / rango, paso = 420 / CURVA.length;
    valores.forEach((v, k) => {
      const b = barras[k], alto = Math.abs(v) / rango * 120;
      b.setAttribute('x', k * paso + 1.5);
      b.setAttribute('width', paso - 3);
      b.setAttribute('class', k === i ? 'elegido' : v < 0 ? 'pierde' : 'gana');
      const attr = { y: v >= 0 ? y0 - alto : y0, height: alto };
      if (animar) gsap.to(b, { attr, duration: 0.5, overwrite: true });
      else { b.setAttribute('y', attr.y); b.setAttribute('height', attr.height); }
    });
    cero.setAttribute('x1', 0); cero.setAttribute('x2', 420); cero.setAttribute('y1', y0); cero.setAttribute('y2', y0);
  }

  ['precio', 'costo', 'fijo', 'mercado'].forEach((id) => $(id).addEventListener('input', actualizar));
  $('mejor').addEventListener('click', () => {
    const e = leer();
    let k = 0;
    CURVA.forEach((c, j) => { if (neta(j, e) > neta(k, e)) k = j; });
    $('precio').value = CURVA[k][0];
    actualizar();
  });
  addEventListener('resize', puntos);
  actualizar();
  abrirPuesto();

  // Un dibujo en pixel art por caso, en el orden de las tarjetas. Cada trazo: x y ancho alto color.
  // Lienzo de 40 x 24 cuadros. r rojo, o rojo oscuro, c crema, g gris, d gris oscuro, y oro, n negro, v verde, l verde claro.
  const TINTAS = { r: '#fc0c35', o: '#8a1a2c', c: '#f6f1e8', g: '#8b8581', d: '#3a3636', y: '#e8b33c', n: '#000', v: '#4f7a3a', l: '#c9d67a' };
  const DIBUJOS = [
    // 1. frasco de salsa y aji
    '10 2 10 3 c,11 5 8 1 g,9 6 12 16 r,8 8 14 12 r,10 11 10 6 c,13 13 4 2 r,10 7 1 3 c,27 9 4 3 r,26 12 5 4 r,25 16 4 3 r,23 19 3 2 r,21 20 2 1 r,28 6 2 3 y,30 5 2 1 y,4 22 32 1 d',
    // 2. caja de paltas
    '10 5 2 2 v,9 7 4 3 v,8 10 6 4 v,17 3 2 2 v,16 5 4 3 v,15 8 6 6 v,25 5 4 1 v,23 6 8 3 v,24 9 6 5 v,25 7 4 6 l,26 9 2 3 o,5 14 30 8 o,5 14 30 2 r,9 17 4 3 n,27 17 4 3 n,16 17 8 2 c,3 22 34 1 d',
    // 3. lavadora con burbujas
    '11 3 18 19 c,13 5 4 2 g,24 5 3 2 r,11 8 18 1 g,15 10 10 1 d,14 11 12 8 d,15 19 10 1 d,16 12 8 6 n,16 15 8 3 r,18 14 3 1 r,13 22 3 1 g,24 22 3 1 g,32 4 3 3 c,34 10 2 2 c,31 14 4 4 c,32 15 2 2 n,5 6 3 3 c,6 7 1 1 n,4 13 2 2 c',
    // 4. molde de queso y tajada
    '8 8 20 2 c,6 10 24 10 y,8 20 20 2 y,6 10 24 2 c,11 13 3 3 d,19 15 4 3 d,23 12 2 2 d,32 14 2 8 y,34 16 2 6 y,36 18 2 4 y,33 18 1 2 d,4 22 34 1 d',
    // 5. bolsa de chifles
    '12 2 2 2 r,16 2 2 2 r,20 2 2 2 r,24 2 2 2 r,12 3 16 3 r,13 6 14 2 o,11 8 18 13 r,12 21 2 1 r,16 21 2 1 r,20 21 2 1 r,24 21 2 1 r,14 10 12 8 c,16 12 4 4 y,17 13 2 2 o,21 11 4 4 y,22 12 2 2 o,3 16 5 4 y,4 17 3 2 o,31 17 5 4 y,32 18 3 2 o,32 10 4 4 y,33 11 2 2 o,3 22 34 1 d',
    // 6. reja y chispas de soldadura
    '5 4 22 2 c,5 19 22 2 c,6 3 2 19 c,11 2 2 20 c,16 1 2 21 c,21 2 2 20 c,25 3 2 19 c,15 0 4 1 r,30 12 4 4 r,32 16 2 6 g,29 10 2 2 y,35 9 2 2 y,28 15 1 1 y,36 14 1 1 y,32 7 1 2 y,3 22 34 1 d',
    // 7. soporte metalico y cotizacion
    '5 5 4 17 g,9 18 14 4 g,9 14 4 4 g,13 16 2 2 g,6 7 2 2 n,6 13 2 2 n,18 19 2 2 n,23 3 13 16 c,25 6 9 1 g,25 9 7 1 g,25 12 9 1 g,25 15 4 2 r,31 14 1 2 r,32 15 1 2 r,34 13 1 3 r,3 22 34 1 d',
    // 8. aire acondicionado y calendario
    '3 3 22 9 c,3 9 22 1 g,5 10 18 1 d,20 5 3 2 r,6 14 2 2 g,7 17 2 2 g,13 14 2 2 g,14 17 2 2 g,20 14 2 2 g,21 17 2 2 g,28 8 10 13 c,28 8 10 3 r,30 6 1 3 g,35 6 1 3 g,30 13 2 2 d,34 13 2 2 d,30 17 2 2 d,34 17 2 2 r,3 22 35 1 d',
    // 9. balanza con monedas
    '19 3 2 17 c,7 5 26 2 c,18 2 4 2 r,14 20 12 2 c,8 7 1 5 g,5 12 8 2 c,6 10 6 2 y,7 8 4 2 y,31 7 1 9 g,28 16 8 2 c,29 14 6 2 y,3 22 34 1 d',
    // 10. bodega con la persiana a medias
    '6 7 28 15 d,5 3 30 4 c,5 7 5 2 r,10 7 5 2 c,15 7 5 2 r,20 7 5 2 c,25 7 5 2 r,30 7 5 2 c,9 10 14 2 g,9 13 14 2 g,9 16 14 1 g,10 18 3 4 n,14 18 8 4 n,26 12 6 10 o,30 17 1 2 y,12 4 16 2 r,3 22 34 1 d'
  ];
  document.querySelectorAll('.pista article').forEach((tarjeta, n) => {
    const rects = DIBUJOS[n].split(',').map((t) => {
      const [x, y, w, h, c] = t.split(' ');
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${TINTAS[c]}"/>`;
    }).join('');
    tarjeta.querySelector('em').insertAdjacentHTML('afterend', `<svg class="dibujo" viewBox="0 0 40 24" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`);
  });

  // Tarjetas: dilema y apuesta. La apuesta queda solo en esta pagina; no se envia a ningun lado.
  const ventana = $('dilema'), apuestas = {};
  let suave = null;
  document.querySelectorAll('.pista article').forEach((tarjeta, n) => {
    tarjeta.querySelector('.abrir').addEventListener('click', () => {
      const [historia, pregunta, opciones] = window.DILEMAS[n];
      $('d-nivel').textContent = tarjeta.querySelector('em').textContent;
      $('d-titulo').textContent = tarjeta.querySelector('h3').textContent;
      $('d-historia').textContent = historia;
      $('d-pregunta').textContent = pregunta;
      $('d-despues').replaceChildren();
      const botones = opciones.map((texto, k) => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = texto;
        b.addEventListener('click', () => apostar(n, k, botones));
        return b;
      });
      $('d-opciones').replaceChildren(...botones);
      if (n in apuestas) apostar(n, apuestas[n], botones);
      document.documentElement.classList.add('con-dilema');
      if (suave) suave.stop();
      ventana.showModal();
    });
  });

  function apostar(n, k, botones) {
    apuestas[n] = k;
    botones.forEach((b, j) => b.setAttribute('aria-pressed', j === k));
    const aviso = document.createElement('p');
    aviso.textContent = 'Apuesta anotada. La comprobamos el 14 de enero.';
    const enlace = document.createElement('a');
    enlace.className = 'boton';
    enlace.textContent = 'Inscribirme gratis';
    enlace.href = ZOOM_URL || '#inscripcion';
    enlace.addEventListener('click', () => ventana.close());
    $('d-despues').replaceChildren(aviso, enlace);
  }

  ventana.addEventListener('click', (e) => { if (e.target === ventana) ventana.close(); });
  ventana.addEventListener('close', () => { document.documentElement.classList.remove('con-dilema'); if (suave) suave.start(); });

  // La pagina corta no trae los actos 3 a 5: se usan elementos sueltos.
  const opcional = (id) => $(id) || document.createElement('div');
  const resumen = opcional('resumen'), venta = opcional('venta'), regla = opcional('regla'), vender = opcional('vender');

  // Actos 2 a 5. Caso inventado: el oraculo supone que pagarian entre 15 y 80 dracmas,
  // y la venta "real" sale al 65% de lo que supuso.
  const inicial = { veredicto: $('veredicto').innerHTML, resumen: resumen.innerHTML };
  const probabilidad = (precio) => Math.max(0, Math.min(1, (80 - precio) / 65));
  const cuadricula = (n, total) => `<pre aria-hidden="true">${('#'.repeat(n) + '.'.repeat(total - n)).match(/.{1,20}/g).join('\n')}</pre>`;
  const reajustar = () => { if (window.ScrollTrigger) ScrollTrigger.refresh(); };
  const ir = (id) => { if (!document.querySelector(id)) return; if (suave) suave.scrollTo(id); else document.querySelector(id).scrollIntoView(); };

  $('dracmas').addEventListener('input', (e) => {
    $('monto').textContent = e.target.value;
    // Otro precio es otra prueba: se borra lo anterior.
    $('veredicto').innerHTML = inicial.veredicto;
    resumen.innerHTML = inicial.resumen;
    venta.replaceChildren();
    regla.disabled = vender.disabled = true;
  });
  $('dracmas').addEventListener('change', reajustar);
  regla.addEventListener('input', (e) => { $('meta').textContent = e.target.value; });

  $('apostar').addEventListener('click', () => {
    const precio = +$('dracmas').value, compran = Math.round(probabilidad(precio) * 100);
    $('veredicto').innerHTML = `${cuadricula(compran, 100)}
      <p class="lead">A ${precio} dracmas comprarían <b>${compran} de 100</b>.</p>
      <p class="nota">Caso inventado. El oráculo supone que pagarían entre 15 y 80 dracmas: eso todavía no lo sabes.</p>`;
    venta.replaceChildren();
    resumen.innerHTML = inicial.resumen;
    regla.disabled = vender.disabled = false;
    reajustar();
    ir('#acto3');
  });

  vender.addEventListener('click', () => {
    const precio = +$('dracmas').value, meta = +regla.value, p = probabilidad(precio);
    const supuso = Math.round(p * 60), vendio = Math.round(p * 60 * 0.65), cumple = vendio >= meta;
    regla.disabled = vender.disabled = true;
    venta.innerHTML = `${cuadricula(vendio, 60)}
      <p class="lead">Compraron <b>${vendio} de 60</b>. Tu regla pedía ${meta}: <b>${cumple ? 'sigues' : 'no sigues'}</b>.</p>
      <p class="nota">La regla quedó grabada. Si la cambias después, ya no es una prueba.</p>`;
    resumen.innerHTML = `<dl>
      <dt>Apostaste</dt><dd>${precio} dracmas</dd>
      <dt>Se suponía</dt><dd>${supuso} de 60</dd>
      <dt>Tu regla</dt><dd>al menos ${meta} de 60</dd>
      <dt>Pasó</dt><dd>${vendio} de 60: ${cumple ? 'sigues' : 'no sigues'}</dd></dl>
      <p class="lead">En el webinar haces esto mismo con tu precio y tus clientes.</p>`;
    reajustar();
  });

  if (!animar || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  if (window.Lenis) {
    const lenis = suave = new Lenis({ anchors: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // Acto 1: la mesa vista desde arriba gira hasta dejar a cada sabio frente a quien mira.
  const acto = document.querySelector('.acto1'), camara = acto.querySelector('.camara');
  const frases = [...acto.querySelectorAll('.parlamento')];
  acto.classList.add('viva');
  // Mesa completa: cabe entre la barra y el texto.
  const lejos = (giro) => ({ rotation: () => giro, x: 0, y: () => -0.05 * acto.offsetHeight,
    scale: () => Math.min(acto.offsetWidth * 1.05, acto.offsetHeight - 230) / camara.offsetWidth });
  // Primer plano del sabio de arriba, sin ampliar la imagen mas alla de sus 2048 px.
  const zoom = () => Math.max(1, Math.min(2.1, 2048 / camara.offsetWidth));
  const cerca = (giro) => ({ rotation: () => giro, x: 0, scale: zoom,
    y: () => 0.33 * camara.offsetWidth * zoom() - 0.08 * acto.offsetHeight });
  const tomas = [lejos(0), ...frases.slice(1, -1).map((f) => cerca(+f.dataset.giro)), lejos(-360)];
  const recorrido = gsap.timeline({ scrollTrigger: { trigger: acto, pin: true, scrub: 0.6, start: 'top top', end: '+=750%', invalidateOnRefresh: true } });
  gsap.set(frases[0], { opacity: 1 });
  recorrido.fromTo(camara, lejos(0), { ...lejos(0), duration: 0.6 });
  frases.slice(1).forEach((frase, i) => {
    recorrido.to(frases[i], { opacity: 0, duration: 0.25 })
      .fromTo(camara, tomas[i], { ...tomas[i + 1], duration: 1, ease: 'power2.inOut', force3D: false, immediateRender: false }, '<')
      .to(frase, { opacity: 1, duration: 0.3 })
      .to({}, { duration: 1.6 });
  });

  gsap.from('.intro > *, h1 span', { y: 36, opacity: 0, duration: 0.8, stagger: 0.09, ease: 'power3.out' });
  gsap.from('.simulador', { y: 60, opacity: 0, duration: 1, delay: 0.2, ease: 'power3.out' });
  gsap.fromTo(visto, { encendidos: 0 }, { encendidos: () => visto.compran, duration: 1.6, delay: 0.6, onUpdate: puntos });
  gsap.to('#avance', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });
  gsap.utils.toArray('.practica li, .dos > div, .inscripcion > *').forEach((el) => {
    gsap.from(el, { y: 50, opacity: 0, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
  });

  // En pantallas anchas los casos avanzan en horizontal mientras se baja.
  gsap.matchMedia().add('(min-width: 60rem) and (min-height: 36rem)', () => {
    const seccion = document.querySelector('.casos'), pista = document.querySelector('.pista');
    seccion.classList.add('horizontal');
    const recorrido = () => pista.scrollWidth - document.documentElement.clientWidth;
    gsap.to(pista, { x: () => -recorrido(), ease: 'none', scrollTrigger: { trigger: seccion, pin: true, scrub: 0.6, start: 'top top', end: () => '+=' + recorrido(), invalidateOnRefresh: true } });
    return () => seccion.classList.remove('horizontal');
  });
})();
