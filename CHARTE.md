# Charte graphique de GROSSECARTE

Charte adoptée : **GROSSECARTE** (`charte/grossecarte.json`), choisie par Thibault le 24 décembre 2026 après l'essai d'Adret puis de trois jeux de couleurs.

## Couleurs

- **Le gros du thème est blanc.** Textes et icônes en bleu nuit, fonds secondaires en gris bleuté très pâle.
- **Une seule couleur vive : le rouge d'origine** (`#b3124f`, `--act`). Il sert à l'action principale, à ce qui est actif, aux liens, au tracé, au bandeau et aux tuiles du profil. Deux couleurs vives, « c'est trop » : pas de deuxième accent, ni bleu, ni vert, ni orange.
- **Choisi n'est pas action.** Dans un panneau, ce qui est choisi (onglet, activité, réglage) est rose, avec texte et filet rouges. Le rouge plein est gardé pour l'action principale et pour ce qui est allumé sur la carte.
- Deux exceptions, jamais décoratives : le jaune pâle des messages passagers, et le rouge brique de ce qui supprime (`--danger`).
- Le bouton « + » est toujours rouge plein ; il ne compte pas dans « un seul grand bouton par écran ».
- Le tracé est le même jour et nuit.
- Option « Montrer la pente sur le tracé », choisie par Thibault le 24 décembre 2026 : bleu nuit en descente, rose à plat, rouge en montée (`pente_trace`), sur le tracé et son profil seulement. Éteinte au départ.
- Les couleurs imposées par la carte (pistes, pentes, avalanche, itinéraires connus) restent les leurs et ne servent qu'à ça.

## Formes et écrans

- Arrondis d'avant : 12 pour les cartes, 16 pour les blocs, 8 à 14 pour les boutons selon leur taille, pilules pour les boutons de la carte.
- Le profil est vivant : bandeau de montagnes, chiffres du compte, menus groupés avec une tuile rose par ligne. Une page grise ou plate a déjà été refusée (« trop fade »).

## Jour et nuit

- Toutes les couleurs de l'interface passent par des variables (`--bg`, `--ink`, `--act`…) définies dans `:root` pour le jour et `:root.nuit` pour la nuit. Un écran nouveau n'écrit jamais une couleur en dur : il reprend une variable.
- La carte garde ses couleurs. Ce qui est posé dessus (tracé, pistes, points) est donc le même jour et nuit.
- L'utilisateur choisit dans Profil, Réglages : Automatique (selon le soleil au centre de la carte), Jour ou Nuit.
- Tout changement visible se vérifie dans les deux versions.

## Icônes : deux familles, chacune à sa place

- **Pleines** (`AD('nom')`, `i-…`) pour la montagne : activités, sommets, refuges, remontées, équipements, et les boutons posés sur la carte. Deux tons de bleu nuit, dessinées entre 4 et 44 sur une grille de 48 : rien ne dépasse.
- **Au trait** (`AD('nom','t')`, `t-…`) pour les menus : profil, réglages, barre du bas, bouton « + », recherche. Trait de 2 sur une grille de 24, d'une seule couleur.
- Le rouge dans une icône pleine porte un sens (tracé, position, feu, fenêtre d'un refuge gardé), jamais une décoration.
- Un symbole simple (étoile, roue) est d'un seul ton et bien centré. Un objet réel est dessiné d'après un objet réel (piolet, skis, chaussure).
- Sources : `atelier/icones/dessins.py` (pleines) et `trait.json` (au trait). La planche `charte/icones.svg` est fabriquée.
- Les signes d'interface (fermer, retour, valider, corriger, annuler) restent au trait de 2, à la couleur du texte.

## Règles communes

1. **La carte d'abord.** L'interface ne reprend jamais une couleur qui veut dire quelque chose sur la carte. Les couleurs de `charte/imposees.json` (pistes, danger d'avalanche, itinéraires, relief) ne servent qu'à leur usage.
2. **Un seul accent**, le rouge. Un seul grand bouton rouge plein par écran, celui de l'action principale.
3. **Icônes** : deux familles, chacune à sa place, décrites plus haut. Une icône seule a toujours un nom (`aria-label`). Pas d'émoji, pas d'icône d'une autre famille.
4. **Au doigt, avec des gants** : 44 px au moins pour tout ce qui se touche, 48 px et plus pour les actions principales.
5. **Lisible en plein soleil** : contraste de 4,5 au moins pour le texte, 3 à partir de 24 px. Jamais de texte sous 12 px, sauf les mentions légales de la carte et l'échelle.
6. **Textes** : français, tutoiement, une majuscule seulement en début de phrase, verbe précis sur les boutons (« Enregistrer », pas « OK »).
7. **Deux états distincts** : ce qui est actif se voit à la forme ou au fond, pas seulement à la couleur.
8. **Même rôle, même forme** : une fiche se ferme toujours par une croix en haut à droite, une page par la flèche en haut à gauche.

## Contrôle

- `python3 outils/charte.py` compare la page aux valeurs permises. Il tourne à chaque fabrication et à chaque envoi sur GitHub ; un écart arrête tout.
- L'agent `charte` (`.claude/agents/charte.md`) relit ce qu'un script ne voit pas : dessin des icônes, hiérarchie, contraste réel, cohérence entre écrans.
- Changer la charte se fait ici et dans `charte/*.json`, jamais en contournant le contrôle.
