# Essai « satellite hiver » (Mont-Blanc)

Thibault a choisi le traitement **ombres éclaircies** (contre naturel et relief marqué), net de près, avec **la neige la plus récente possible**.
Il préfère le rendu du 19 mars (soleil haut). La page montre donc la neige du 1er décembre 2026 dans la lumière du 19 mars, à côté de la vraie image du 1er décembre.
Mars n'est changé que là où décembre dit clairement autre chose. De près, sur sept secteurs côté France, les photos IGN d'été sont enneigées d'après le satellite.
Assembler plusieurs dates de décembre a été écarté : les parties dégagées du 14 sont voilées, et la neige y diffère peu du 1er.
Rien n'est branché dans l'appli. Aucun détail n'est créé par IA : mesures du satellite, altitudes, formules fixes.

`python3 atelier/essais/satellite-hiver/fabriquer.py DOSSIER` écrit la page d'essai et ses images, qui ne sont pas gardées dans le dépôt.

Il reste à le porter dans `src/calc.js` et à le vérifier dans l'appli, ailleurs que sur ce massif.

## En 3D

`vue3d.py DOSSIER_2D SORTIE` pose l'image fabriquée par `fabriquer.py` sur le relief, et écrit une page à part (`vue3d.html`, avec le même MapLibre que l'appli).

- Relief : LiDAR HD de l'IGN, sinon RGE ALTI, un point tous les 7 m ; Terrain Tiles hors de France, avec un raccord adouci.
- Autour du massif, sur 100 km : l'image du 19 mars seule, à 20 m, pour l'horizon.
- Les tons sombres sont un peu éclaircis, car en 3D on regarde surtout des versants à l'ombre.
- Les noms cachés par une montagne sont masqués en suivant la ligne de vue sur le relief.
- Tout le versant français des hauts sommets (`FACES`), photo de l'IGN à 40 cm et relief à 1,7 m. La neige y est rangée par une règle (névés de la photo, creux, pentes moins raides) d'après la quantité vue par le satellite : ce n'est pas l'état réel d'un couloir. Au-delà de la frontière, retour en douceur à l'image du satellite.
- La page ne peut pas dépasser 512 fichiers : `emballer` regroupe les tuiles et leur donne des noms courts (`tuiles.json`).
- Prendre la couche LiDAR HD `LAMB93` : la couche `WGS84G` répète une ligne sur deux ou trois, ce qui fait des marches dans les pentes raides. L'appli utilise encore `WGS84G` (`src/calc.js`).
