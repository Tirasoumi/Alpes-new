# Charte graphique de GROSSECARTE

**Charte en cours de choix** (`charte/essai.json`). Adret a été essayée puis jugée trop terne. On garde ses icônes en deux tons, et on revient à une base blanche avec le rouge d'origine et la forme des menus d'avant.

Trois jeux de couleurs sont à l'essai dans Profil, Réglages : Glacier (blanc, bleu nuit, rouge d'origine), D'origine (blanc, sapin, rouge d'origine), Rouge vif (blanc, ardoise, rouge suisse). Deux familles d'icônes aussi : pleines (`i-…`) et au trait (`t-…`), dans la même planche.
Une fois le choix fait : garder un seul jeu, retirer les réglages d'essai, figer la charte.

Demandes de Thibault à respecter : le gros du thème est blanc ; bouton « + » rouge, pas orange ; étoile et roue des réglages d'un seul ton, bien centrées ; « Comprendre les cotations » garde son point d'interrogation ; le profil doit être vivant (bandeau, chiffres, groupes de couleur).

## Jour et nuit

- Toutes les couleurs de l'interface passent par des variables (`--bg`, `--ink`, `--act`…) définies dans `:root` pour le jour et `:root.nuit` pour la nuit. Un écran nouveau n'écrit jamais une couleur en dur : il reprend une variable.
- La carte garde ses couleurs. Ce qui est posé dessus (tracé, pistes, points) est donc le même jour et nuit.
- L'utilisateur choisit dans Profil, Réglages : Automatique (selon le soleil au centre de la carte), Jour ou Nuit.
- Tout changement visible se vérifie dans les deux versions.

## Icônes

- Dessinées sur une grille de 48, entre 4 et 44 : **rien ne dépasse**, rien ne touche rien par accident.
- Formes pleines, deux tons (encre et ciel). **L'orange n'est pas obligatoire** : il porte toujours un sens (tracé, position, feu, refuge gardé), jamais une décoration.
- Un objet réel est dessiné d'après un objet réel (piolet, skis, chaussure).
- Une seule source, `charte/icones.svg`, appelée par `AD('nom')` dans la page et reprise par la 3D.
- Les signes d'interface (fermer, retour, valider, corriger, annuler) restent au trait de 2, à la couleur du texte.

## Règles communes

1. **La carte d'abord.** L'interface ne reprend jamais une couleur qui veut dire quelque chose sur la carte. Les couleurs de `charte/imposees.json` (pistes, danger d'avalanche, itinéraires, relief) ne servent qu'à leur usage.
2. **Un seul accent par écran**, sur l'action principale. Le reste est en encre sur panneau.
3. **Icônes** : une seule famille, celle décrite plus haut. Une icône seule a toujours un nom (`aria-label`). Pas d'émoji, pas d'icône d'une autre famille.
4. **Au doigt, avec des gants** : 44 px au moins pour tout ce qui se touche, 48 px et plus pour les actions principales.
5. **Lisible en plein soleil** : contraste de 4,5 au moins pour le texte, 3 à partir de 24 px. Jamais de texte sous 12 px, sauf les mentions légales de la carte et l'échelle.
6. **Textes** : français, tutoiement, une majuscule seulement en début de phrase, verbe précis sur les boutons (« Enregistrer », pas « OK »).
7. **Deux états distincts** : ce qui est actif se voit à la forme ou au fond, pas seulement à la couleur.
8. **Même rôle, même forme** : une fiche se ferme toujours par une croix en haut à droite, une page par la flèche en haut à gauche.

## Contrôle

- `python3 outils/charte.py` compare la page aux valeurs permises. Il tourne à chaque fabrication et à chaque envoi sur GitHub ; un écart arrête tout.
- L'agent `charte` (`.claude/agents/charte.md`) relit ce qu'un script ne voit pas : dessin des icônes, hiérarchie, contraste réel, cohérence entre écrans.
- Changer la charte se fait ici et dans `charte/*.json`, jamais en contournant le contrôle.
