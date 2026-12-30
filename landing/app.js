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

  const FIN = INICIO + 75 * 60000;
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
  const visto = { utilidad: 925.87, compran: 208, encendidos: 0 };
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
    const meta = { utilidad: neta(i, e), compran: CURVA[i][1] * e.mercado, encendidos: Math.round(CURVA[i][1] * e.mercado) };
    if (animar) gsap.to(visto, { ...meta, duration: 0.6, ease: 'power2.out', overwrite: true, onUpdate: () => { textos(); puntos(); } });
    else { Object.assign(visto, meta); textos(); puntos(); }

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

  // Actos 2 a 5. Caso inventado: el oraculo supone que pagarian entre 15 y 80 dracmas,
  // y la venta "real" sale al 65% de lo que supuso.
  const inicial = { veredicto: $('veredicto').innerHTML, resumen: $('resumen').innerHTML };
  const probabilidad = (precio) => Math.max(0, Math.min(1, (80 - precio) / 65));
  const cuadricula = (n, total) => `<pre aria-hidden="true">${('#'.repeat(n) + '.'.repeat(total - n)).match(/.{1,20}/g).join('\n')}</pre>`;
  const reajustar = () => { if (window.ScrollTrigger) ScrollTrigger.refresh(); };
  const ir = (id) => { if (suave) suave.scrollTo(id); else document.querySelector(id).scrollIntoView(); };

  $('dracmas').addEventListener('input', (e) => {
    $('monto').textContent = e.target.value;
    // Otro precio es otra prueba: se borra lo anterior.
    $('veredicto').innerHTML = inicial.veredicto;
    $('resumen').innerHTML = inicial.resumen;
    $('venta').replaceChildren();
    $('regla').disabled = $('vender').disabled = true;
  });
  $('dracmas').addEventListener('change', reajustar);
  $('regla').addEventListener('input', (e) => { $('meta').textContent = e.target.value; });

  $('apostar').addEventListener('click', () => {
    const precio = +$('dracmas').value, compran = Math.round(probabilidad(precio) * 100);
    $('veredicto').innerHTML = `${cuadricula(compran, 100)}
      <p class="lead">A ${precio} dracmas comprarían <b>${compran} de 100</b>.</p>
      <p class="nota">Caso inventado. El oráculo supone que pagarían entre 15 y 80 dracmas: eso todavía no lo sabes.</p>`;
    $('venta').replaceChildren();
    $('resumen').innerHTML = inicial.resumen;
    $('regla').disabled = $('vender').disabled = false;
    reajustar();
    ir('#acto3');
  });

  $('vender').addEventListener('click', () => {
    const precio = +$('dracmas').value, meta = +$('regla').value, p = probabilidad(precio);
    const supuso = Math.round(p * 60), vendio = Math.round(p * 60 * 0.65), cumple = vendio >= meta;
    $('regla').disabled = $('vender').disabled = true;
    $('venta').innerHTML = `${cuadricula(vendio, 60)}
      <p class="lead">Compraron <b>${vendio} de 60</b>. Tu regla pedía ${meta}: <b>${cumple ? 'sigues' : 'no sigues'}</b>.</p>
      <p class="nota">La regla quedó grabada. Si la cambias después, ya no es una prueba.</p>`;
    $('resumen').innerHTML = `<dl>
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
  const recorrido = gsap.timeline({ scrollTrigger: { trigger: acto, pin: true, scrub: 0.6, start: 'top top', end: '+=500%', invalidateOnRefresh: true } });
  gsap.set(frases[0], { opacity: 1 });
  recorrido.fromTo(camara, lejos(0), { ...lejos(0), duration: 0.6 });
  frases.slice(1).forEach((frase, i) => {
    recorrido.to(frases[i], { opacity: 0, duration: 0.25 })
      .fromTo(camara, tomas[i], { ...tomas[i + 1], duration: 1, ease: 'power2.inOut', force3D: false, immediateRender: false }, '<')
      .to(frase, { opacity: 1, duration: 0.3 })
      .to({}, { duration: 0.6 });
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
