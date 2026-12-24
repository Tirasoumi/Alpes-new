# Charte graphique de GrosseCarte

Trois directions sont proposées : `charte/topo.json`, `charte/balise.json`, `charte/glacier.json`.
Celle qui est adoptée est nommée dans `charte/active.json`. Sans ce fichier, aucune n'est adoptée :
le contrôle refuse alors toute couleur, taille, forme ou ombre qui n'existe pas déjà dans l'appli (`charte/etat.json`).

## Règles communes, quelle que soit la direction

1. **La carte d'abord.** L'interface ne reprend jamais une couleur qui veut dire quelque chose sur la carte. Les couleurs de `charte/imposees.json` (pistes, danger d'avalanche, itinéraires, relief) ne servent qu'à leur usage.
2. **Un seul accent par écran**, sur l'action principale. Le reste est en encre sur panneau.
3. **Icônes** : grille de 24, dessin dans 20, une seule famille de trait. Une icône seule a toujours un nom (`aria-label`). Pas d'émoji, pas d'icône d'une autre famille.
4. **Au doigt, avec des gants** : 44 px au moins pour tout ce qui se touche, 48 px et plus pour les actions principales.
5. **Lisible en plein soleil** : contraste de 4,5 au moins pour le texte, 3 à partir de 24 px. Jamais de texte sous 13 px, sauf les mentions légales de la carte.
6. **Textes** : français, tutoiement, une majuscule seulement en début de phrase, verbe précis sur les boutons (« Enregistrer », pas « OK »).
7. **Deux états distincts** : ce qui est actif se voit à la forme ou au fond, pas seulement à la couleur.
8. **Même rôle, même forme** : une fiche se ferme toujours par une croix en haut à droite, une page par la flèche en haut à gauche.

## Contrôle

- `python3 outils/charte.py` compare la page aux valeurs permises. Il tourne à chaque fabrication et à chaque envoi sur GitHub ; un écart arrête tout.
- L'agent `charte` (`.claude/agents/charte.md`) relit ce qu'un script ne voit pas : dessin des icônes, hiérarchie, contraste réel, cohérence entre écrans.
- Changer la charte se fait ici et dans `charte/*.json`, jamais en contournant le contrôle.
