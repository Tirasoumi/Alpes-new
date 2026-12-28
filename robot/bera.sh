#!/bin/bash
# Range les bulletins copiés par robot/bera.mjs : les PDF dans la publication GitHub « bera » (hors de l'historique, qui grossirait de 45 Mo par jour),
# le sommaire bera.json sur la branche « bera ». Les PDF partent d'abord : le sommaire ne nomme que des fichiers déjà en ligne.
#   GH_TOKEN, DEPOT (proprietaire/nom) et METEOFRANCE_CLE sont donnés par .github/workflows/bera.yml
set -u
O=${1:?dossier}; export GH_REPO=$DEPOT
node "$(dirname "$0")/bera.mjs" "$O"; rate=$?
unset METEOFRANCE_CLE
ls "$O"/pdf/*.pdf >/dev/null 2>&1 || exit $rate
gh release view bera >/dev/null 2>&1 || gh release create bera --prerelease --title 'Bulletins d’avalanche (BERA)' --notes 'Copie automatique des bulletins officiels de Météo-France, Licence Ouverte 2.0. Seul le dernier bulletin de chaque massif compte : vérifie sa date.' || exit 1
gh release upload bera "$O"/pdf/*.pdf --clobber || exit 1
(cd "$O" && rm -rf .git && git init -q -b bera && git add bera.json && git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' commit -qm "Bulletins du $(date -u +'%F %H:%M')" &&
  timeout 60 git push -fq "https://x-access-token:$GH_TOKEN@github.com/$DEPOT" bera) || exit 1
# Ménage : un PDF que le sommaire ne nomme plus reste deux jours, pour les téléphones qui ont encore l'ancien sommaire
limite=$(date -u -d '2 days ago' +%FT%TZ)
gh release view bera --json assets --jq ".assets[]|select(.createdAt<\"$limite\")|.name" | while read -r f; do grep -qF "\"$f\"" "$O/bera.json" || gh release delete-asset bera "$f" --yes; done
exit $rate
