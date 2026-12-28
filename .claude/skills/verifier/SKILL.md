---
name: verifier
description: Vérifie une modification de GROSSECARTE dans la vraie page, de bout en bout, en cherchant à la casser. À lancer après tout changement de la page, des calculs, du robot, des règles ou des tests, et avant de dire que c'est fini. Pas pour un simple texte de documentation.
---

# Vérifier une modification

But : savoir que ça marche, pas le supposer. On conduit l'appli comme une personne, sur un téléphone, en montagne.

Depuis la racine du dépôt, `export PYTHONDONTWRITEBYTECODE=1`. Machine neuve : `pip install playwright mapbox_vector_tile numpy Pillow`.

1. **Fabriquer.** `atelier/fabriquer.sh`. Un refus se corrige à la source, jamais dans le contrôle.
2. **Tests du sujet.** `grep -l "<mot du sujet>" atelier/tests/t*.py`, puis `atelier/tests/lancer.sh 46 53`. Une nouveauté sans test : en écrire un. Vérifier qu'il échoue sans la modification.
   Règles Firestore : la commande est en tête de `regles.mjs`, `groupes.mjs` et `mesures.mjs`.
3. **Essayer soi-même.** Un script Playwright court, hors du dépôt, avec de vrais appuis (jamais les fonctions internes). Les tests `tNN.py` montrent comment atteindre chaque écran avec des données factices. Jamais de vrai compte. En ligne, mettre d'abord `alpes.mes.ok` à `non` dans localStorage, sinon on fausse les chiffres d'utilisation.
4. **Chercher à casser**, selon le sujet : retour arrière, double appui, fermer et rouvrir, champ vide ou très long, `<b>x</b>` dans un texte, sans réseau, réseau muet, sans GPS, sans compte, donnée absente. L'appli doit dire ce qu'elle ne sait pas, jamais l'inventer.
   Pour un changement large : `python3 atelier/tests/hasard.py 7`, puis d'autres numéros et `pannes`. Il touche l'appli au hasard et note ce qui casse.
5. **Regarder.** Tout changement visible : captures en jour et en nuit, 390 × 800 et 360 × 640, lues une par une. Puis l'agent `charte`.
6. **Vitesse.** Si le démarrage, `sw.js` ou le poids changent : `python3 atelier/tests/vitesse.py`, avant et après, sur la même machine (`RACINE=` pour l'autre version).
7. **Relire.** `/code-review medium` sur la branche, et corriger ce qui est juste. Pour les comptes, les règles ou ce que publient les utilisateurs : lire aussi `SECURITE.md`.
8. **Remettre à leur place** les fichiers fabriqués si on n'est pas le fil Publication : `git checkout -- index.html version.json charte/icones.svg`.

La suite complète (`atelier/tests/lancer.sh`) dépasse souvent dix minutes : la lancer en arrière-plan. Elle est obligatoire avant une publication. Le robot n'y est essayé que si `osmium` est installé.

## Ce qu'on rend

Ce qui a été lancé, ce que ça a montré, et ce qui n'a **pas** été essayé (vrai téléphone, vrai compte, source bloquée ici). Un test « réussi seul » après un échec à plusieurs se signale. Si ça ne se fabrique pas ou ne démarre pas, donner l'erreur.
