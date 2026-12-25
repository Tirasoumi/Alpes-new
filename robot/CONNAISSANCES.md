# Le robot des données de GROSSECARTE

Ce que le robot fait, ce que l'appli attend de lui, et la règle pour qu'ils restent d'accord.

- Vérifié pour la version : v73
- Format des fichiers : 1
- Empreinte de `src/partage.js` : `f44911f8354e`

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
| `index.json` | format, date, carreaux présents (`cases`), carreaux non lus (`trous`, vide depuis que tout vient d'un seul extrait) | | |
| `ski/X-Y.json` | par carreau de 14 km (zoom 11) : pistes `p`, remontées `r`, itinéraires de pistes `q` | OpenStreetMap, extrait « Alpes » de Geofabrik | ODbL 1.0 |
| `stations.json` | par carreau : nom, emprise, site des stations | OpenStreetMap, extrait « Alpes » de Geofabrik | ODbL 1.0 |
| `c2c/X-Y.json` | par carreau d'un demi-degré : refuges `h` (places gardées et non gardées, équipement sans gardien, site) et courses `c` (nom, activités, cotation, dénivelé, altitude, qualité, orientations, version) | Camptocamp | CC BY-SA 3.0 |
| `sommets/X-Y.json` | par carreau d'un demi-degré : toutes les courses d'alpinisme, avec ou sans refuge. La même ligne que dans `c2c/`, puis la position (souvent le sommet) et les refuges de départ (numéro, nom, carreau, type) | Camptocamp | CC BY-SA 3.0 |
| `courses/N.json` | descriptions des courses d'alpinisme, en 200 lots (numéro de la course modulo 200) : résumé `s`, itinéraire `d`, matériel `g`, remarques `r`, langue `l`, matériel de glacier `gl`, durée `j`, altitudes `z` et `dz`, hauteur des difficultés `dd`, points d'accès `ac`. Textes sans images ni liens | Camptocamp | CC BY-SA 3.0 |
| `topos/N.json` | topos papier, en 200 lots comme `courses/` : `r` numéro de la course ou du site vers les numéros des livres, `l` les livres (titre, auteur, éditeur, année, pages, ISBN, site, langues, épuisé). Ni couverture, ni contenu, ni topo numérique | Camptocamp | CC BY-SA 3.0 |
| `journal.txt` | ce qui s'est passé au dernier passage | | |

Il ne copie que ces données publiques. Il n'a accès ni aux comptes, ni aux sorties, ni aux points des utilisateurs.

## Comment l'appli s'en sert

- Module `COPIE` dans la page : lit `index.json` à l'ouverture, puis seulement les carreaux utiles, gardés sur l'appareil jusqu'à la copie suivante.
- Un carreau absent de `cases` et de `trous` est vide. Un carreau de `trous`, une copie absente ou d'un autre format : l'appli demande en direct à Overpass, comme avant.
- Alpinisme : le calque lit `c2c/` (refuges de départ) et `sommets/` (toutes les courses, regroupées par sommet ; carreaux dans `courses.cases` du sommaire), la fiche d'une course lit son lot dans `courses/`. Sans `courses` dans le sommaire, la fiche dit que la description n'est pas encore là et renvoie à Camptocamp.
- Topos papier : `TOPO.bloc` lit le lot de la course ou du site dans `topos/`. Sans `topos` dans le sommaire, rien ne s’affiche.
- Fiche refuge : le refuge Camptocamp retenu est à moins de 150 m, ou à moins de 700 m avec un mot du nom en commun. Il complète l'équipement hors gardiennage et le site officiel quand Refuges.info ne dit rien, et donne la liste des courses.

## S'il y a un souci

- L'extrait d'OpenStreetMap ne se télécharge pas, ou contient deux fois moins de carreaux que la dernière fois : la copie précédente est gardée.
- Camptocamp ne répond plus : les refuges et les descriptions déjà connus sont gardés.
- Topos : environ 1 300 livres relus à chaque passage (un quart d’heure à une demi-heure), parce qu’un lien ajouté entre un livre et une course ne change aucun numéro de version. S’il manque du temps ou du réseau, les liens d’avant sont gardés.
- Descriptions : environ une heure la première fois. Ensuite, seules les fiches corrigées depuis (numéro de version) sont relues. Ce qui manque attend le passage suivant.
- GitHub met en pause un programme mensuel si le dépôt ne bouge plus pendant 60 jours. Il suffit de le relancer dans l'onglet Actions.
- L'arrêter : onglet Actions, « Robot des données », menu « … », « Disable workflow ». Effacer la branche `donnees` retire la copie.

## Sources de l'appli : copiées ou lues en direct

| Serveur | Sert à | Robot |
| --- | --- | --- |
| `raw.githubusercontent.com` | la copie du robot | c'est lui qui l'écrit |
| `overpass-api.de` | pistes, remontées, stations | **copié** (le robot prend les mêmes données chez Geofabrik) ; direct en secours |
| `download.geofabrik.de` | extrait mensuel d'OpenStreetMap (2,2 Go, trié avec osmium) | lu par le robot seulement |
| `api.camptocamp.org` | refuges, courses et descriptions | **copié** ; illisible en direct depuis une page web |
| `www.camptocamp.org` | liens vers les fiches, les guides et les topos | liens seulement |
| `www.librairiesindependantes.com`, `www.google.com` | acheter un topo papier : par son ISBN, ou une recherche | liens seulement |
| `www.google.com` | lien « S’y rendre » vers le rendez-vous d’une sortie de groupe (Google Maps) | lien seulement |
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
| `alpes-topo.firebaseapp.com` et Google Firebase | comptes, sauvegardes et passages publiés sur les refuges | direct : données des utilisateurs, le robot n'y touche jamais |
| `www.wikidata.org`, `fr.wikipedia.org`, `en.wikipedia.org`, `www.youtube.com`, `creativecommons.org` | liens et licences | liens seulement |
| `tirasoumi.github.io` | la page elle-même : l’appli Android y prend ses mises à jour | direct, seulement quand on touche le bouton |
| `tuiles.local`, `tuiles.invalid` | adresses internes du cache de l'appareil | n'existe pas sur Internet |
| `tirasoumi.github.io` | adresse du site, écrite dans les liens d’invitation aux groupes ; rien n’y est lu | non concerné : les groupes sont des données de comptes (Firestore) |

## Journal

- v73 : sorties proposées à un groupe, rôles, classements par activité : pas concerné, ce sont des données de comptes (Firestore).
- v72 : pseudo et photo de profil choisis à la création du compte, les mêmes partout : pas concerné, ce sont des données de comptes (Firestore).
- v71 : classement des groupes (résultats de ski par jour, trophées, séjours passés) : les pistes suivies se cherchent sur l’appareil dans la copie du robot, sans rien lui demander de plus. Format inchangé. Appli Android : popup qui annonce chaque nouvelle version, pas concerné.
- v70 : groupes d’amis (créer, inviter, position partagée sur la carte) : pas concerné, ces données privées vivent dans Firebase et le robot n’y touche pas.
- v69 : appli Android, bouton « Mettre à jour l’appli » qui reprend la page du site (`version.json`) : pas concerné.
- v68 : refuges, onglet « Communauté » (passages publiés par les utilisateurs, photos examinées sur l’appareil) : pas concerné, ces données vivent dans Firebase et le robot n’y touche pas.
- v67 : charte définitive (blanc, bleu nuit, un seul rouge ; icônes pleines pour la montagne, au trait pour les menus) : pas concerné.
- v66 : code source rangé dans `atelier/`, balises d'installation rétablies : pas concerné.
- v65 : nom GROSSECARTE, trois jeux de couleurs et icônes au trait à l'essai, profil refait, une icône de refuge passe devant un tracé enregistré quand on la touche : pas concerné. Premier passage complet du robot réussi (666 carreaux de pistes, 2 052 refuges, 11 060 courses).
- v64 : les pistes viennent de l'extrait « Alpes » de Geofabrik et non plus du serveur Overpass, trop chargé pour tout lire d'un coup. Même rangement, même format. `src/partage.js` contient les filtres communs.
- v63 : création du robot. Charte Adret et choix jour ou nuit : pas concerné.
