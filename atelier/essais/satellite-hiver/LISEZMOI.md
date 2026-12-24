# Essai « satellite hiver » (Mont-Blanc)

Image Sentinel-2 du 19 mars 2026. Trois traitements ont été comparés (naturel, ombres éclaircies, relief marqué) ; Thibault a choisi **ombres éclaircies**.
La page compare maintenant ce rendu seul et le même, net de près : photos aériennes IGN enneigées d'après le satellite, sur trois secteurs côté France.
Rien n'est branché dans l'appli. Aucun détail n'est créé par IA : mesures du satellite, altitudes, formules fixes.

`python3 atelier/essais/satellite-hiver/fabriquer.py DOSSIER` écrit la page d'essai et ses images, qui ne sont pas gardées dans le dépôt.

Il reste à le porter dans `src/calc.js` et à le vérifier dans l'appli, ailleurs que sur ce massif.
