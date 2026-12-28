#!/bin/sh
# Fabrique index.html et refuse tout ce qui casserait la syntaxe, la charte ou l'accord avec le robot
set -e
cd "$(dirname "$0")/.."
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
(cd atelier/page && cat [1-9]*.js) | sed 's#^<script>{##; s#^}</script></body></html>##; s#/\*BORDERS\*/#{}#; s#/\*CRETE\*/#[0,0]#; s#/\*EUROPE\*/#{noms:{}}#' | (echo '{'; cat; echo '}') > "$T/page.js"
sed 's#/\*BORDERS\*/#{}#' src/calc.js > "$T/calc.js"
node --check "$T/page.js"; node --check "$T/calc.js"; node --check src/partage.js
python3 atelier/icones/planche.py
python3 atelier/assembler.py
python3 outils/charte.py
python3 outils/robot.py
python3 atelier/version.py
