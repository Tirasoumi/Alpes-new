# Le robot des données de GrosseCarte

Ce que le robot fait, ce que l'appli attend de lui, et la règle pour qu'ils restent d'accord.

- Vérifié pour la version : v63
- Format des fichiers : 1
- Empreinte de `src/partage.js` : `d25342e4a714`

## La règle

À chaque fonctionnalité ou modification de l'appli, avant de publier :

1. **Se demander si le robot est concerné.** Il l'est si la nouveauté lit une source nouvelle, demande un champ de plus sur une piste, une remontée, une station, un refuge ou une course, change la zone couverte, ou change la façon de ranger ou d'afficher ces données.
2. **Si oui, l'adapter** dans `src/partage.js` (questions posées et rangement, communs à l'appli et au robot) ou `robot/collecte.mjs` (déroulement). Augmenter `FORMAT` dès que la forme des fichiers change : l'appli ignore une copie d'un autre format et lit les sources en direct en attendant la nouvelle. Le robot se relance tout seul quand l'un de ces deux fichiers est publié.
3. **Actualiser cette fiche** : version, empreinte, tableaux, et une ligne au journal, même pour dire « pas concerné ».

`python3 outils/robot.py` contrôle tout cela à chaque fabrication. S'il n'est pas d'accord, la fabrication s'arrête.

## Ce qu'il copie

Une fois par mois (le 4, vers 3 h 17 UTC), et à chaque changement de son code. Le résultat va sur la branche `donnees`, en une seule version : l'historique du dépôt ne grossit pas.

| Fichier | Contenu | Source | Licence |
| --- | --- | --- | --- |
| `index.json` | format, date, carreaux présents (`cases`), carreaux non lus (`trous`) | | |
| `ski/X-Y.json` | par carreau de 14 km (zoom 11) : pistes `p`, remontées `r`, itinéraires de pistes `q` | OpenStreetMap, par Overpass | ODbL 1.0 |
| `stations.json` | par carreau : nom, emprise, site des stations | OpenStreetMap, par Overpass | ODbL 1.0 |
| `c2c/X-Y.json` | par carreau d'un demi-degré : refuges `h` (places gardées et non gardées, équipement sans gardien, site) et courses `c` (nom, activités, cotation, dénivelé, altitude, qualité, orientations) | Camptocamp | CC BY-SA 3.0 |
| `journal.txt` | ce qui s'est passé au dernier passage | | |

Il ne copie que ces données publiques. Il n'a accès ni aux comptes, ni aux sorties, ni aux points des utilisateurs.

## Comment l'appli s'en sert

- Module `COPIE` dans la page : lit `index.json` à l'ouverture, puis seulement les carreaux utiles, gardés sur l'appareil jusqu'à la copie suivante.
- Un carreau absent de `cases` et de `trous` est vide. Un carreau de `trous`, une copie absente ou d'un autre format : l'appli demande en direct à Overpass, comme avant.
- Fiche refuge : le refuge Camptocamp retenu est à moins de 150 m, ou à moins de 700 m avec un mot du nom en commun. Il complète l'équipement hors gardiennage et le site officiel quand Refuges.info ne dit rien, et donne la liste des courses.

## S'il y a un souci

- Un serveur refuse un bloc : le bloc est coupé en quatre, puis la copie précédente de ces carreaux est gardée. Après six refus de suite, le robot n'insiste plus.
- Camptocamp ne répond plus : les refuges déjà connus sont gardés.
- GitHub met en pause un programme mensuel si le dépôt ne bouge plus pendant 60 jours. Il suffit de le relancer dans l'onglet Actions.
- L'arrêter : onglet Actions, « Robot des données », menu « … », « Disable workflow ». Effacer la branche `donnees` retire la copie.

## Sources de l'appli : copiées ou lues en direct

| Serveur | Sert à | Robot |
| --- | --- | --- |
| `raw.githubusercontent.com` | la copie du robot | c'est lui qui l'écrit |
| `overpass-api.de` | pistes, remontées, stations | **copié** ; direct en secours |
| `api.camptocamp.org` | refuges et courses | **copié** ; illisible en direct depuis une page web |
| `www.camptocamp.org` | liens vers les fiches et les guides | liens seulement |
| `www.refuges.info` | refuges, fiches, photos, commentaires | direct : lisible par la page, change souvent, gardé 7 jours |
| `data.geopf.fr` | cartes, photos, relief, lieux IGN | direct : trop lourd |
| `wmts.geo.admin.ch`, `api3.geo.admin.ch` | cartes et lieux suisses | direct : trop lourd |
| `tiles.maps.eox.at` | satellite Sentinel-2 | direct : trop lourd |
| `sentinel-cogs.s3.us-west-2.amazonaws.com`, `earth-search.aws.element84.com` | images satellite récentes | direct : change tous les jours |
| `s3.amazonaws.com` | relief hors LiDAR | direct : trop lourd |
| `tiles.openfreemap.org` | noms et lieux OpenStreetMap | direct |
| `tile.waymarkedtrails.org`, `hiking.waymarkedtrails.org` | itinéraires balisés | direct |
| `brouter.de`, `valhalla1.openstreetmap.de`, `routing.openstreetmap.de` | calcul d'itinéraire | direct : dépend du tracé |
| `photon.komoot.io`, `geocoding-api.open-meteo.com` | recherche de lieux | direct : dépend du texte |
| `regions.avalanches.org`, `static.avalanche.report` | bulletins d'avalanche | direct : change tous les jours, jamais une copie vieille d'un mois |
| `meteofrance.com`, `whiterisk.ch`, `bollettini.aineva.it` | bulletins officiels | liens seulement |
| `alpes-topo.firebaseapp.com` et Google Firebase | comptes et sauvegardes | direct : données privées, le robot n'y touche jamais |
| `www.wikidata.org`, `fr.wikipedia.org`, `en.wikipedia.org`, `www.youtube.com`, `creativecommons.org` | liens et licences | liens seulement |
| `tuiles.local`, `tuiles.invalid` | adresses internes du cache de l'appareil | n'existe pas sur Internet |

## Journal

- v63 : création du robot. Charte Adret et choix jour ou nuit : pas concerné.
