#!/bin/sh
# Copia a publico/ solo lo que la pagina usa. Despues: wrangler deploy
set -e
cd "$(dirname "$0")"
rm -rf publico
mkdir -p publico/fonts publico/vendor publico/img
cp img/*.webp publico/img/
cp index.html styles.css app.js datos.js dilemas.js webinar.ics vista-previa.png publico/
cp fonts/IBMPlexMono-400.ttf fonts/mono-700.woff2 fonts/pixel.woff2 fonts/LICENSE-pixelify.txt fonts/LICENSE-ibm-plex.txt publico/fonts/
cp vendor/gsap.min.js vendor/ScrollTrigger.min.js vendor/lenis.min.js vendor/LICENSE-lenis.txt publico/vendor/
