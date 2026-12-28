#!/bin/bash
# Tests dans un vrai navigateur, avec des serveurs factices.
#   atelier/tests/lancer.sh            tous les tests (5 à 15 min selon la machine, trois à la fois ; ENSEMBLE=1 pour un par un)
#   atelier/tests/lancer.sh 46 53 54   seulement ceux-là
# Il faut Python avec playwright, numpy et Pillow, et Chrome (sinon : CHROME=/chemin/vers/chrome).
cd "$(dirname "$0")/../.."; R=$PWD; mkdir -p /tmp/essais /tmp/site; rm -rf /tmp/site/*; cp ./*.* /tmp/site/
# Les tests anciens veulent voir toutes les rubriques du profil d'un coup, sans la limite sans compte
python3 - <<'P'
import re
CSS='#prof#prof#prof :is(#fo,#pv,#pz,#pm,#pa)[id][id]{display:block!important}#prof#prof#prof #ac[id][id]{display:grid!important}'
s=open('/tmp/site/index.html').read();i=s.index('</style>');s=s[:i]+CSS+s[i:]
s,n=re.subn(r'FREE=\{routes:3,points:9\}','FREE={routes:99,points:99}',s);assert n==1;open('/tmp/site/index.html','w').write(s)
P
(cd /tmp/site && exec python3 -m http.server 8123 >/dev/null 2>&1) & A=$!; (exec python3 -m http.server 8124 >/dev/null 2>&1) & B=$!; trap 'kill $A $B' EXIT; sleep 1
rate=0; cd atelier/tests; export PYTHONPATH="$PWD/commun${PYTHONPATH:+:$PYTHONPATH}"
# Trois à la fois. Un test qui échoue est relancé une fois seul : certains ne supportent pas une machine chargée. On dit lesquels, pour les corriger
un() {
  timeout 300 python3 "t$1.py" ${ARG:-x} > "/tmp/essais/t$1.txt" 2>&1; l=$(grep -a "^errors\|Error:\|Traceback" "/tmp/essais/t$1.txt" | tail -1)
  case "$l" in "errors []") echo "t$1 errors []$2" ;; *) [ -n "$2" ] && echo "t$1 ${l:-pas de verdict, voir /tmp/essais/t$1.txt}"; return 1 ;; esac
}
R1=$(mktemp); export -f un
printf '%s\n' ${@:-$(ls t*.py | sed "s/^t//;s/\.py$//" | sort -n)} | xargs -P "${ENSEMBLE:-3}" -I{} bash -c 'un {} || echo {} >> '"$R1"
for t in $(sort "$R1"); do un "$t" " (échec à plusieurs, réussi seul : à surveiller)" || rate=1; done; rm -f "$R1"
cd ../..
if command -v osmium >/dev/null; then osmium cat atelier/tests/robot.osm -o /tmp/e.osm.pbf --overwrite; node atelier/tests/robot.mjs > /tmp/essais/robot.txt 2>&1 && echo "robot $(grep -c 'sortie' /tmp/essais/robot.txt) passages" || rate=1; else echo "robot : osmium absent (apt-get install osmium-tool), test sauté"; fi
node atelier/tests/saisons.mjs > /tmp/essais/saisons.txt 2>&1 && echo "dates de garde des refuges errors []" || { echo "dates de garde des refuges en échec"; rate=1; }
node atelier/tests/robot-escalade.mjs > /tmp/essais/robot-escalade.txt 2>&1 && echo "robot escalade $(grep -c "^ok" /tmp/essais/robot-escalade.txt) contrôles" || { echo "robot escalade en échec"; rate=1; }
node atelier/tests/robot-bera.mjs > /tmp/essais/robot-bera.txt 2>&1 && echo "robot bera $(grep -c "^ok" /tmp/essais/robot-bera.txt) contrôles" || { echo "robot bera en échec"; rate=1; }
node atelier/tests/robot-vol.mjs > /tmp/essais/robot-vol.txt 2>&1 && echo "robot parapente $(grep -c "^ok" /tmp/essais/robot-vol.txt) contrôles" || { echo "robot parapente en échec"; rate=1; }
exit $rate
