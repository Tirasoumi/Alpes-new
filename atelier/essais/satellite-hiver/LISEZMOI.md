# Essai « satellite hiver » (Mont-Blanc)

Thibault a choisi le traitement **ombres éclaircies** (contre naturel et relief marqué), net de près, avec **la neige la plus récente possible**.
La page compare le dernier passage dégagé (1er décembre 2026) et le 19 mars 2026. De près, sur sept secteurs côté France (trois pour mars), les photos IGN d'été sont enneigées d'après le satellite.
Assembler plusieurs dates de décembre a été écarté : les parties dégagées du 14 sont voilées, et la neige y diffère peu du 1er.
Rien n'est branché dans l'appli. Aucun détail n'est créé par IA : mesures du satellite, altitudes, formules fixes.

`python3 atelier/essais/satellite-hiver/fabriquer.py DOSSIER` écrit la page d'essai et ses images, qui ne sont pas gardées dans le dépôt.

Il reste à le porter dans `src/calc.js` et à le vérifier dans l'appli, ailleurs que sur ce massif.
