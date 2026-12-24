# Essai « satellite hiver » (Mont-Blanc)

Thibault a choisi le traitement **ombres éclaircies** (contre naturel et relief marqué), net de près, avec **la neige la plus récente possible**.
Il préfère le rendu du 19 mars (soleil haut). La page montre donc la neige du 1er décembre 2026 dans la lumière du 19 mars, à côté de la vraie image du 1er décembre.
Mars n'est changé que là où décembre dit clairement autre chose. De près, sur sept secteurs côté France, les photos IGN d'été sont enneigées d'après le satellite.
Assembler plusieurs dates de décembre a été écarté : les parties dégagées du 14 sont voilées, et la neige y diffère peu du 1er.
Rien n'est branché dans l'appli. Aucun détail n'est créé par IA : mesures du satellite, altitudes, formules fixes.

`python3 atelier/essais/satellite-hiver/fabriquer.py DOSSIER` écrit la page d'essai et ses images, qui ne sont pas gardées dans le dépôt.

Il reste à le porter dans `src/calc.js` et à le vérifier dans l'appli, ailleurs que sur ce massif.
