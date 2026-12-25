#!/bin/bash
# Relit le bulletin toutes les 10 min pendant la journée de ski, et pousse chaque relevé sur la branche « ouvertures ».
# GitHub retarde ou saute souvent les départs programmés : un seul passage reste donc en route 5 h 30, puis celui qui attend prend la suite.
#   GH_TOKEN et DEPOT (proprietaire/nom) sont donnés par .github/workflows/ouvertures.yml
# Essais : DUREE et PAUSE en secondes, POUSSER=0 pour ne rien envoyer
set -u
export TZ=Europe/Paris
O=${1:?dossier}; T0=$(date +%s); DUREE=${DUREE:-19800}; PAUSE=${PAUSE:-600}
min() { echo $((10#$(date +%H) * 60 + 10#$(date +%M))); }
publier() {
  # Une seule version sur la branche : l'historique du dépôt ne grossit pas
  (cd "$O" && rm -rf .git && ls ./*.json >/dev/null && git init -q -b ouvertures && git add . && git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' commit -qm "Ouvertures du $(date -u +'%F %H:%M')" &&
    { [ "${POUSSER:-1}" = 0 ] || timeout 60 git push -fq "https://x-access-token:$GH_TOKEN@github.com/$DEPOT" ouvertures; })
}
# Un relevé raté n'arrête pas la journée ; le passage n'est en échec que si le dernier l'est
relever() { node "$(dirname "$0")/ouvertures.mjs" "$O" && publier; }
m=$(min)
# Parti trop tôt, entre 6 h et 8 h : on attend 8 h
if [ "$m" -ge 360 ] && [ "$m" -lt 480 ]; then sleep $(((480 - m) * 60)); fi
relever; rate=$?
while m=$(min); [ "$m" -ge 480 ] && [ "$m" -lt 1030 ] && [ $(($(date +%s) - T0 + PAUSE)) -lt "$DUREE" ]; do sleep "$PAUSE"; relever; rate=$?; done
exit $rate
