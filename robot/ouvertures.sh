#!/bin/bash
# Fait un des quatre relevés du jour (heures dans robot/ouvertures.mjs), et le pousse sur la branche « ouvertures ».
# GitHub retarde ou saute souvent les départs programmés : il y en a trois par heure, et ceux qui n'ont rien à faire s'arrêtent aussitôt.
#   GH_TOKEN et DEPOT (proprietaire/nom) sont donnés par .github/workflows/ouvertures.yml
#   FORCER=1 : relever tout de suite, quelle que soit l'heure (lancement à la main)
# Essais : POUSSER=0 pour ne rien envoyer
set -u
O=${1:?dossier}; R="$(dirname "$0")/ouvertures.mjs"
publier() {
  # Une seule version sur la branche : l'historique du dépôt ne grossit pas
  (cd "$O" && rm -rf .git && ls ./*.json >/dev/null && git init -q -b ouvertures && git add . && git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' commit -qm "Ouvertures du $(date -u +'%F %H:%M')" &&
    { [ "${POUSSER:-1}" = 0 ] || timeout 60 git push -fq "https://x-access-token:$GH_TOKEN@github.com/$DEPOT" ouvertures; })
}
s=0
[ "${FORCER:-0}" = 1 ] || s=$(node "$R" "$O" attente) || exit 1
if [ "$s" = non ]; then echo 'Rien à relever maintenant'; exit 0; fi
echo "Relevé dans $s s"; sleep "$s"
node "$R" "$O" && publier
