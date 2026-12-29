#!/bin/sh
# Prépare les fichiers web embarqués dans l'appli
set -e
cd "$(dirname "$0")"
python3 ../atelier/version.py --controle
rm -rf www && mkdir www
cp ../index.html ../firebase.js ../filtre-photos.js ../europe.json ../grande-casse.webp ../maplibre-gl.js ../maplibre-gl.css ../confidentialite.html ../mentions.html ../icon-192.png ../icon-512.png ../manifest.webmanifest ../red-hat-text.woff2 ../red-hat-display.woff2 ../version.json www/
NODE_PATH="$PWD/node_modules" npx esbuild ../src/native.js --bundle --minify --format=iife --target=es2020 --outfile=www/native.js
# APK d'essai : décollages pas encore dans la copie en ligne (préparés par android.yml, jamais envoyés dans le dépôt)
if [ -f essai/index.json ]; then cp -r essai www/essai; fi
# native.js doit être chargé avant le reste
sed -i 's#<div id="map"></div>#<script src="native.js"></script><div id="map"></div>#' www/index.html
grep -q 'src="native.js"' www/index.html
