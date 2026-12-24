# Essai « satellite hiver » (Mont-Blanc)

Trois traitements d'une même image Sentinel-2 (19 mars 2026), à comparer côte à côte : naturel, ombres éclaircies, relief marqué.
Rien n'est branché dans l'appli. Aucun détail n'est créé par IA : mesures du satellite, altitudes, formules fixes.

`python3 atelier/essais/satellite-hiver/fabriquer.py DOSSIER` écrit la page d'essai et ses images, qui ne sont pas gardées dans le dépôt.

Si un traitement est retenu, il reste à le porter dans `src/calc.js` et à le vérifier dans l'appli, ailleurs que sur ce massif.
