#!/bin/bash
# Tests dans un vrai navigateur, avec des serveurs factices.
#   atelier/tests/lancer.sh            tous les tests (15 min environ)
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
rate=0; cd atelier/tests
<<<<<<< HEAD
for t in ${@:-28 29 30 31 32 33 35 37 38 39 43 44 46 47 48 50 51 52 53 54 55 56 57 58 59 60 61 62 63 64 65 70 74 75 76 78 79 80 81 82 90 91 93 94}; do
=======
for t in ${@:-28 29 30 31 32 33 35 37 38 39 43 44 46 47 48 50 51 52 53 54 55 56 57 58 59 60 61 62 63 64 65 70 74 75 76 78 79 80 81 82 90 91 94 97}; do
>>>>>>> origin/claude/project-thread-n5bi1y
  timeout 300 python3 "t$t.py" ${ARG:-x} > "/tmp/essais/t$t.txt" 2>&1; l=$(grep -a "^errors\|Error:\|Traceback" "/tmp/essais/t$t.txt" | tail -1)
  echo "t$t ${l:-pas de verdict, voir /tmp/essais/t$t.txt}"; case "$l" in "errors []") ;; *) rate=1 ;; esac
done
cd ../..
if command -v osmium >/dev/null; then osmium cat atelier/tests/robot.osm -o /tmp/e.osm.pbf --overwrite; node atelier/tests/robot.mjs > /tmp/essais/robot.txt 2>&1 && echo "robot $(grep -c 'sortie' /tmp/essais/robot.txt) passages" || rate=1; else echo "robot : osmium absent (apt-get install osmium-tool), test sauté"; fi
node atelier/tests/robot-escalade.mjs > /tmp/essais/robot-escalade.txt 2>&1 && echo "robot escalade $(grep -c "^ok" /tmp/essais/robot-escalade.txt) contrôles" || { echo "robot escalade en échec"; rate=1; }
exit $rate
