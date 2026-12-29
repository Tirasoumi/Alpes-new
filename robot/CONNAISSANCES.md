# Le robot des données de GROSSECARTE

Ce que le robot fait, ce que l'appli attend de lui, et la règle pour qu'ils restent d'accord.

- Vérifié pour la version : v87
- Format des fichiers : 1
- Empreinte de `src/partage.js` : `955198361d28`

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
| `index.json` | format, date, carreaux présents (`cases`), carreaux non lus (`trous`, vide depuis que tout vient d'extraits complets) | | |
| `ski/X-Y.json` | par carreau de 14 km (zoom 11) : pistes `p`, remontées `r`, itinéraires de pistes `q` | OpenStreetMap, extraits de Geofabrik, un par pays d'Europe | ODbL 1.0 |
| `abris/X-Y.json` | par carreau d'un demi-degré : refuges (`k` = r) et cabanes sans gardien (`k` = c), nom, position, altitude, places, site, téléphone, ouverture ; ni privés, ni en ruine | OpenStreetMap, mêmes extraits | ODbL 1.0 |
| `stations.json` | par carreau : nom, emprise, site des stations | OpenStreetMap, extraits de Geofabrik, un par pays d'Europe | ODbL 1.0 |
| `cimes/X-Y.json` | par carreau d'un demi-degré : sommets nommés (`natural=peak` ou `volcano`) `[nom, latitude, longitude, altitude]`, altitude 0 si elle manque ou ne se lit pas | OpenStreetMap, mêmes extraits | ODbL 1.0 |
| `lieux/X-Y.json` | lieux à voir, par carreau d'un demi-degré : genre `g` (v point de vue, c cascade, l lac, n grotte, arche ou gorge, p patrimoine, s curiosité), nom `n`, position `m`, rang `r` (3 : dès le zoom 11, puis 2, 1 et 0 de plus en plus près), altitude `a`, hauteur d'une cascade `h`, direction de la vue `d`, Wikidata `q`, Wikipédia `w`. Points de vue et cascades : tous. Le reste : avec un nom ; patrimoine et curiosités, seulement s'ils ont une fiche Wikidata ou Wikipédia ; lacs, seulement avec un article, ou en France et dans les Alpes avec une fiche ou une altitude. Ni lieu privé, ni lieu détruit. Rangement dans `robot/lieux.mjs`, que la page n'embarque pas | OpenStreetMap, mêmes extraits | ODbL 1.0 |
| `c2c/X-Y.json` | par carreau d'un demi-degré : refuges `h` (places gardées et non gardées, équipement sans gardien, site, période d'ouverture `o` telle qu'elle est écrite, vide si absente ou si la copie date d'avant ce champ) et courses `c` (nom, activités, cotation, dénivelé, altitude, qualité, orientations, version) | Camptocamp | CC BY-SA 3.0 |
| `vtt/X-Y.json` | par carreau d'un demi-degré : itinéraires VTT avec tracé `l` (allégé à 8 m), textes `s`, `d`, `r` (remis en forme), cotations `u`, `v`, `e`, autres activités de la fiche `a`. Un itinéraire est rangé dans chaque carreau traversé ; sans tracé, ou avec un tracé réduit à son début (moins de 300 m, ou moins de distance que de montée annoncée : `PARTAGE.entier`), il est laissé de côté | Camptocamp | CC BY-SA 3.0 |
| `raquettes/X-Y.json` | par carreau d'un demi-degré : itinéraires à raquettes avec tracé, même forme que `vtt/`, mais avec la cotation `c` (R1 à R5, vide si elle manque), la montée `h`, le point haut `z` et les orientations `o`. Sans tracé, ou avec un tracé réduit à son début, l'itinéraire est laissé de côté | Camptocamp | CC BY-SA 3.0 |
| `sommets/X-Y.json` | par carreau d'un demi-degré : toutes les courses d'alpinisme, avec ou sans refuge. La même ligne que dans `c2c/`, puis la position (souvent le sommet) et les refuges de départ (numéro, nom, carreau, type) | Camptocamp | CC BY-SA 3.0 |
| `courses/N.json` | descriptions des courses d'alpinisme, en 200 lots (numéro de la course modulo 200) : résumé `s`, itinéraire `d`, matériel `g`, remarques `r`, langue `l`, matériel de glacier `gl`, durée `j`, altitudes `z` et `dz`, hauteur des difficultés `dd`, points d'accès `ac`, tracé `t` quand quelqu'un l'a dessiné, environ une course sur cinq (`g` sa version, `l` ses lignes allégées, `a` à 1 s'il est à grands traits). Textes sans images ni liens | Camptocamp | CC BY-SA 3.0 |
| `vtt/X-Y.json` | par carreau d'un demi-degré : itinéraires VTT avec tracé `l` (allégé à 8 m), textes `s`, `d`, `r` (remis en forme), cotations `u`, `v`, `e`, autres activités de la fiche `a`. Un itinéraire est rangé dans chaque carreau traversé ; sans tracé, il est laissé de côté | Camptocamp | CC BY-SA 3.0 |
| `grimpe/X-Y.json` | escalade, par carreau d'un demi-degré : sites `l` (falaise `s`, paroi `p`, blocs `b` : nom, position, altitude, nombre de voies annoncé, cotations, hauteurs, orientations, saison, marche d'approche, pluie, rocher, enfants, numéros des voies `r`) et leurs voies `v` (cotations libre et obligatoire, équipement, hauteur, orientations, exposition). Une voie sans site est rattachée au site du même nom tout proche, sinon à une paroi formée du début de son nom | Camptocamp | CC BY-SA 3.0 |
| `voies/N.json` | textes des sites et des voies d'escalade, en 200 lots (numéro modulo 200) : résumé, description et longueurs, matériel, remarques, accès, périodes et interdictions. Textes sans images ni liens | Camptocamp | CC BY-SA 3.0 |
| `cascades/X-Y.json` | par carreau d'un demi-degré : tous les itinéraires de cascade de glace. Numéro, nom, glace, hauteur, engagement, danger (X1 à X5), mixte, qualité, orientations, version, position, 1 pour du dry-tooling | Camptocamp | CC BY-SA 3.0 |
| `glace/N.json` | descriptions des cascades, en 200 lots, même forme que `courses/` | Camptocamp | CC BY-SA 3.0 |
| `vol/X-Y.json` | par carreau d'un demi-degré : décollages de parapente. Vents `o` et `od`, altitude `a`, restrictions `r`, speed riding `sr` (seulement si la FFVL le cite ; `so` lieu réservé à lui, `zo` espace sans décollage précis), `x` 1 interdit, 2 interdit sauf autorisation, 3 fermé pour le moment, `ty` « a » un atterrissage (interdit : seul cas où il est montré à part), `au` autorisation à chaque vol, dangers `w`, règles `rv`, conditions `ci`, montée à pied décrite `hk`, minutes du parking `pk`, niveau IPPI `nv`, atterrissages proches `at`, montée à pied `mo`, idée de hike & fly `hf`. `s` dit la source | FFVL (France), Camptocamp, ParaglidingEarth (hors de France) | Licence Ouverte 2.0 pour la FFVL ; CC BY-SA 3.0 pour les deux autres |
| `vol-sources.json` | ce que chaque source a donné au dernier passage : le robot s'en sert si l'une d'elles ne répond pas. L'appli ne le lit pas | les mêmes | les mêmes |
| `topos/N.json` | topos papier, en 200 lots comme `courses/` : `r` numéro de la course ou du site vers les numéros des livres, `l` les livres (titre, auteur, éditeur, année, pages, ISBN, site, langues, épuisé). Ni couverture, ni contenu, ni topo numérique | Camptocamp | CC BY-SA 3.0 |
| `journal.txt` | ce qui s'est passé au dernier passage | | |

Il ne copie que ces données publiques. Il n'a accès ni aux comptes, ni aux sorties, ni aux points des utilisateurs.

## Les ouvertures des pistes (robot à part)

`.github/workflows/ouvertures.yml` lance `robot/ouvertures.sh` de décembre à avril : quatre relevés par jour, à 8 h 30, 10 h, 12 h 30 et 15 h (heure de Paris, `RELEVES` dans `robot/ouvertures.mjs`), choix de Thibault le 28 décembre 2026. GitHub saute beaucoup de départs programmés : il y en a trois par heure. Chacun attend le relevé de l'heure qui vient, rattrape un relevé manqué, ou s'arrête aussitôt (`lu`, dans `stations.json`, donne l'heure du dernier). Une station ratée est relue une minute après. Des passages « annulés » ou très courts dans l'onglet Actions sont normaux ; lancé à la main, il relève tout de suite et remplace celui qui attend. Moins de la moitié des stations lues : le départ suivant recommence. Il lit le bulletin public des 65 stations de `robot/stations-ski.json` (`bulletinv3.lumiplan.pro`), une page à la fois avec une seconde de pause. Sur la branche `ouvertures`, il écrit `stations.json` (nom et zone de chaque station, en rectangles) et un fichier par station, comme `la-plagne.json` : heure du bulletin (`maj`), pistes `p` et remontées `r`, chacune avec nom, couleur ou type, état, heure d'ouverture, heure de fermeture (minutes) et message.

- Aucune condition de réutilisation trouvée sur le bulletin. Thibault a choisi de le lire sans attendre d'accord (La Plagne le 24 décembre 2026, les autres stations françaises le 28). Si une station s'y oppose : retirer sa ligne de `robot/stations-ski.json` et son fichier de la branche `ouvertures` ; pour tout arrêter, onglet Actions, puis effacer la branche.
- Ajouter une station : son identifiant et son nom dans `outils/stations-ski.mjs`, sa page enregistrée, puis relancer cet outil. Il retrouve les noms sur la carte (mêmes règles que la page, lues dans sa source), en déduit la zone et refuse une station trop peu reconnue. Deux stations voisines se partagent la carte sans se recouvrir. À relancer aussi si OpenStreetMap a beaucoup changé.
- Certaines stations marquent « prévu » le matin et n'y touchent plus : la page dit alors « Prévue ouverte aujourd’hui », pas « Ouverte ». L'heure « Mis à jour le » d'un bulletin est celle de la page, pas celle du dernier changement fait par la station.
- Pas lues : les stations dont la page de l’ancien site (`bulletin.lumiplan.pro`) est figée depuis des mois (Alpe d’Huez, Orcières, Saint-Lary, Ax, Font-Romeu…) et celles dont la page est sans pistes (Serre Chevalier, Pra Loup). Les Sept Laux et Plaine-Joux, encore à jour sur l’ancien site, y sont lues (`ancien` dans la liste).
- Bulletin illisible ou trop court : rien n'est écrit, la copie d'avant reste avec son heure. Au-delà de 3 h 30 en journée (`FRAIS`, à revoir si les heures des relevés changent), l'appli ne s'en sert plus et dit « ouvertures inconnues ».
- L'appli relie les noms du bulletin à ceux d'OpenStreetMap (`etatDe`, dans `39-itineraire-ski.js`). Un nom non reconnu reste « état inconnu », jamais « ouvert ».
- Pendant le guidage (« C'est parti »), l'appli relit cette copie toutes les 30 min et cherche un autre trajet si une étape à venir est fermée.
- Autre station : l'ajouter dans `STATIONS` du robot et dans celui de `39-itineraire-ski.js`, avec sa zone, après avoir comparé les noms.

## Les bulletins d'avalanche en PDF (robot à part)

`.github/workflows/bera.yml` lance `robot/bera.sh` de novembre à juin, plusieurs fois entre 13 h et 17 h (heure universelle), puis le soir et le matin pour les corrections. `robot/bera.mjs` demande à Météo-France l'en-tête des 35 massifs (`public-api.meteofrance.fr/public/DPBRA/v1`, `/massif/BRA`, format `xml`), puis le PDF de ceux qui ont changé. Service gratuit, 50 demandes par minute, Licence Ouverte 2.0.

- PDF : fichiers de la publication GitHub « bera » (1,2 Mo chacun, hors de l'historique du dépôt). Un ancien PDF reste deux jours. Sommaire `bera.json` sur la branche `bera` : par numéro de massif, fichier `f`, rédaction `d`, fin de validité `v`.
- Clé : secret GitHub `METEOFRANCE_CLE`, au nom de Thibault, valable jusqu'au **28 décembre 2027**. La refaire avant : portail-api.meteofrance.fr, « Bulletin Avalanche », « Utiliser », « API Key », durée 31536000. Le secret peut contenir toute la commande copiée, le robot n'en garde que la clé et ne l'écrit jamais.
- L'appli (`pdfDe`, dans `51-avalanche.js`) ne propose jamais un PDF périmé. Sans copie, elle garde les liens vers le site de Météo-France. Le niveau, les couleurs et les textes viennent toujours de l'EAWS, en direct.
- Un massif muet garde son bulletin d'avant ; plus de la moitié de muets met le passage en échec.

## Comment l'appli s'en sert

- Module `COPIE` dans la page : lit `index.json` à l'ouverture, puis seulement les carreaux utiles, gardés sur l'appareil jusqu'à la copie suivante.
- Un carreau absent de `cases` et de `trous` est vide. Un carreau de `trous`, une copie absente ou d'un autre format : l'appli demande en direct à Overpass, comme avant.
- Reconnaître les sommets (`53-sommets.js`) : lit les carreaux `cimes/` à moins de 120 km. Le versant espagnol des Pyrénées n'est pas dans les extraits : l'appli y lit OpenFreeMap en direct, comme partout si `cimes` manque au sommaire.
- Lieux à voir (`55-lieux.js`) : lit `lieux/` (carreaux dans `lieux.cases` du sommaire) dès le zoom 11. Sans `lieux` dans le sommaire, rien ne s'affiche. La photo et le texte sont lus en direct chez Wikimedia, à l'ouverture d'une fiche seulement.
- Alpinisme : le calque lit `c2c/` (refuges de départ) et `sommets/` (toutes les courses, regroupées par sommet ; carreaux dans `courses.cases` du sommaire), la fiche d'une course lit son lot dans `courses/`. Sans `courses` dans le sommaire, la fiche dit que la description n'est pas encore là et renvoie à Camptocamp.
- Escalade : le calque lit `grimpe/` (carreaux dans `escalade.cases` du sommaire), une fiche lit son lot dans `voies/`. Sans `escalade` dans le sommaire, l'appli dit que les voies ne sont pas encore dans la copie : Camptocamp ne peut pas être lu depuis une page web, il n'y a donc pas de lecture en direct.
- Cascade de glace : le calque lit `cascades/` (carreaux dans `cascades.cases` du sommaire), regroupé par secteur (le nom avant « : ») ; la fiche lit son lot dans `glace/`. Sans `cascades` dans le sommaire, l'appli dit qu'elles ne sont pas encore là.
- Parapente : le calque lit `vol/` (carreaux dans `vol.cases` du sommaire). Sans `vol` dans le sommaire, l'appli dit que les décollages ne sont pas encore là. Le même lieu dans deux sources, à moins de 250 m, ne compte qu'une fois : la FFVL d'abord. La montée à pied est l'altitude du décollage moins celle de l'atterrissage le plus proche à vol d'oiseau, 8 km au plus.
- Topos papier : `TOPO.bloc` lit le lot de la course ou du site dans `topos/`. Sans `topos` dans le sommaire, rien ne s’affiche.
- Fiche refuge : le refuge Camptocamp retenu est à moins de 150 m, ou à moins de 700 m avec un mot du nom en commun. Il complète l'équipement hors gardiennage et le site officiel quand Refuges.info ne dit rien, et donne la liste des courses.
- Itinéraires à VTT et à raquettes : ajoutés au sommaire sous `vtt` et `raquettes`, sans changer le format. Une copie qui ne les a pas encore n'en montre aucun. Les sorties (comptes rendus) ne sont pas copiées : leur licence (CC BY-NC-ND) interdit de les modifier, l'appli met un lien.

## S'il y a un souci

- Jusqu'à trois pays d'OpenStreetMap ne se téléchargent pas : leur copie précédente est gardée et leurs noms sont dans `index.json` (`ski.manque`). Au-delà, ou s'il y a deux fois moins de carreaux que la dernière fois, toute la copie précédente est gardée.
- Camptocamp ne répond plus : les refuges et les descriptions déjà connus sont gardés.
- Topos : environ 1 300 livres relus à chaque passage (un quart d’heure à une demi-heure), parce qu’un lien ajouté entre un livre et une course ne change aucun numéro de version. S’il manque du temps ou du réseau, les liens d’avant sont gardés.
- Cascades de glace : une demi-heure à une heure la première fois, puis seulement les fiches corrigées.
- Descriptions : deux à trois heures la première fois. Ensuite, seules les fiches corrigées depuis (numéro de version) sont relues. Ce qui manque attend le passage suivant.
- Escalade : travail à part (« escalade »), après le reste, limité à 5 h. La première lecture (environ 19 000 fiches) demande probablement plusieurs passages : la carte est complète dès le premier si les sites sont tous lus, les textes manquants arrivent au passage suivant. Pour ne pas attendre un mois : onglet Actions, « Robot des données », partie « escalade ». Le nombre qui manque est dans `escalade.manque` et dans `journal.txt`.
- GitHub met en pause un programme mensuel si le dépôt ne bouge plus pendant 60 jours. Il suffit de le relancer dans l'onglet Actions.
- L'arrêter : onglet Actions, « Robot des données », menu « … », « Disable workflow ». Effacer la branche `donnees` retire la copie.

## Sources de l'appli : copiées ou lues en direct

| Serveur | Sert à | Robot |
| --- | --- | --- |
| `raw.githubusercontent.com` | la copie du robot | c'est lui qui l'écrit |
| `overpass-api.de` | pistes, remontées, stations | **copié** (le robot prend les mêmes données chez Geofabrik) ; direct en secours |
| `www.openstreetmap.org` | fiche d'un refuge | lien seulement |
| `download.geofabrik.de` | extraits mensuels d'OpenStreetMap, un par pays d'Europe (environ 30 Go en tout, triés l'un après l'autre avec osmium puis réunis) | lu par le robot seulement |
| `api.camptocamp.org` | refuges, courses, itinéraires à VTT et à raquettes, cascades, topos et descriptions | **copié** ; illisible en direct depuis une page web |
| `www.data.gouv.fr`, qui renvoie vers `static.data.gouv.fr` | « Terrains de pratique de la FFVL » (Licence Ouverte 2.0) : décollages, atterrissages, restrictions et speed riding en France | lu par le robot seulement, **copié** |
| `www.paragliding.earth` | décollages en Suisse et en Italie | **copié** ; l'appli n'a que le lien vers la fiche |
| `federation.ffvl.fr` | fiche officielle d'un décollage | lien seulement |
| `connect.garmin.com` | importer un tracé dans ses parcours, exporter une activité (l’appli n’y envoie rien) | liens seulement |
| `www.camptocamp.org` | liens vers les fiches, les guides et les topos | liens seulement |
| `www.librairiesindependantes.com`, `www.google.com` | acheter un topo papier : par son ISBN, ou une recherche | liens seulement |
| `script.google.com` | envoi des notifications de sortie (notifications/Code.js) | direct : compte de l'utilisateur, jamais copié |
| `www.google.com` | lien « S’y rendre » vers le rendez-vous d’une sortie de groupe (Google Maps) | lien seulement |
| `wa.me`, `www.instagram.com` | envoyer une sortie par message (WhatsApp, Instagram) | liens seulement |
| `www.refuges.info` | refuges, fiches, photos, commentaires | direct : lisible par la page, change souvent, gardé 7 jours |
| `data.geopf.fr` | cartes, photos, relief, lieux IGN | direct : trop lourd |
| `wmts.geo.admin.ch`, `api3.geo.admin.ch` | cartes et lieux suisses | direct : trop lourd |
| `tiles.maps.eox.at` | satellite Sentinel-2 | direct : trop lourd |
| `sentinel-cogs.s3.us-west-2.amazonaws.com`, `earth-search.aws.element84.com` | images satellite récentes | direct : change tous les jours |
| `s3.amazonaws.com` | relief hors LiDAR | direct : trop lourd |
| `commons.wikimedia.org`, `upload.wikimedia.org`, `thumb.wikimedia.org` | photos libres autour d'un itinéraire, quand on ouvre l'onglet « Photos » : trop nombreuses et trop changeantes pour une copie | direct |
| `tiles.openfreemap.org` | noms et lieux OpenStreetMap ; revêtement et types de voies sous un itinéraire ouvert ; sommets en Espagne, ou si la copie `cimes/` manque | direct |
| `tile.waymarkedtrails.org`, `hiking.waymarkedtrails.org` | itinéraires balisés | direct |
| `brouter.de`, `valhalla1.openstreetmap.de`, `routing.openstreetmap.de` | calcul d'itinéraire | direct : dépend du tracé |
| `photon.komoot.io`, `geocoding-api.open-meteo.com` | recherche de lieux | direct : dépend du texte |
| `api.open-meteo.com` (page d'accueil `open-meteo.com`) | météo sur quatre jours au point haut d'un itinéraire ou d'une course | direct : change à chaque heure, et seulement quand on ouvre la page ; gardée trente minutes sur l'appareil |
| `www.ign.es`, `cache.kartverket.no`, `ags.cuzk.gov.cz`, `gis.lmi.is` | cartes d'Espagne, Norvège, Tchéquie, Islande (et photos d'Espagne et de Tchéquie) | direct : images affichées à la demande ; licences ouvertes, source citée sur la carte |
| `mapsneu.wien.gv.at`, `mapy.geoportal.gov.pl`, `service.pdok.nl`, `wmts.geoportail.lu` | photos aériennes d'Autriche, Pologne, Pays-Bas, Luxembourg | direct, comme ci-dessus ; Pologne et Luxembourg refusent nos machines d'essai, pas vues en vrai (Sentinel-2 prend la place si ça échoue) |
| `sgx.geodatenzentrum.de` | TopPlusOpen, carte de secours de toute l'Europe (agence allemande BKG) | direct, seulement si OpenTopoMap ne répond pas |
| `regions.avalanches.org`, `static.avalanche.report` (crédit : `www.avalanches.org`) | bulletins d'avalanche, contours et couleurs des massifs | direct : change tous les jours, jamais une copie vieille d'un mois |
| `github.com` | PDF des bulletins d'avalanche français, copiés chaque jour (`bera.yml`) | copie : le site de Météo-France n'a pas d'adresse par massif |
| `aludes.aragon.es`, `avalanche.report`, `avalanches.sk`, `bpa.icgc.cat`, `en.ilmatieteenlaitos.fi`, `en.vedur.is`, `lauegi.report`, `lavinprognoser.se`, `lawine.salzburg.at`, `lawinenwarndienst.bayern.de`, `lawinenwarndienst.ktn.gv.at`, `lawiny.gopr.pl`, `lawiny.topr.pl`, `meteo.arso.gov.si`, `oberoesterreich.avalanche-warnings.eu`, `warnung.vorarlberg.at`, `www.aemet.es`, `www.horskasluzba.cz`, `www.lawine-steiermark.at`, `www.lawinenwarndienst-niederoesterreich.at`, `www.meteo.ad`, `www.meteo.gov.ua`, `www.meteoromania.ro`, `www.sais.gov.uk`, `www.varsom.no` | bulletins officiels des autres pays | liens seulement ; les niveaux viennent du réseau EAWS, comme en France |
| `meteofrance.com`, `whiterisk.ch`, `www.slf.ch`, `bollettini.aineva.it` | bulletins officiels | liens seulement |
| `alpes-topo.firebaseapp.com` et Google Firebase | comptes, sauvegardes et passages publiés sur les refuges | direct : données des utilisateurs, le robot n'y touche jamais |
| `www.wikidata.org`, `commons.wikimedia.org`, `upload.wikimedia.org` et `thumb.wikimedia.org` (images), et Wikipédia dans la langue de l'article (`fr.wikipedia.org`, `en.wikipedia.org`…) | photo, auteur et présentation d'un lieu à voir ou d'un itinéraire | direct : seulement quand on ouvre la fiche |
| `www.youtube.com`, `creativecommons.org`, `www.openstreetmap.org` | liens et licences | liens seulement |
| `tirasoumi.github.io` | la page elle-même : l’appli Android y prend ses mises à jour | direct, seulement quand on touche le bouton |
| `api.github.com` | les mêmes fichiers de mise à jour, quand le site sert encore l’ancienne page juste après une publication | direct, seulement à ce moment-là (60 demandes par heure et par adresse) |
| `github.com` | l’APK du lien des amis, ouvert dans le navigateur du téléphone | lien seulement, quand on touche « Télécharger » |
| `tuiles.local`, `tuiles.invalid` | adresses internes du cache de l'appareil | n'existe pas sur Internet |
| `tirasoumi.github.io` | adresse du site, écrite dans les liens d’invitation aux groupes ; rien n’y est lu | non concerné : les groupes sont des données de comptes (Firestore) |

## Relancer une seule partie

Onglet Actions, « Robot des données », « Run workflow » : `tout`, `ski` (pistes, 10 min), `c2c` (refuges et courses, une heure ou plus) ou `raquettes` (25 min). Geofabrik refuse parfois les machines de GitHub : le robot essaie deux adresses, trois fois, et garde la copie précédente s'il échoue. Il suffit alors de relancer `ski`.

## Zone couverte

OpenStreetMap (pistes, remontées, stations, refuges et cabanes) : toute l'Europe de l'appli, latitude 27 à 71,5, longitude -32 à 45 (`EUROPE` dans `src/partage.js`). Camptocamp (refuges, courses, VTT, cascades, topos) : latitude 41,2 à 51,2, longitude -5,3 à 14 (`ZONE`), la France entière et les Alpes. Lancé depuis une autre branche que `main`, le robot n'écrit jamais dans `donnees` : il joint son résultat au passage, ou l'écrit dans `donnees-europe` si on coche « copie ».

Le choix des pays d'Europe (Profil, « Mes pays ») ne change pas cette zone. Tant que `index.json` n'a pas `ski.zone`, l'appli suit l'ancienne zone et dit que les pistes ne sont pas encore là.

## Journal

- À venir, robot « vol » et « escalade » : **corrigé**, même format. Un décollage sans nom ne fait plus échouer « vol », et le chemin d'un atterrissage ne passe plus à un décollage dont on ne connaît pas la commune. Hors de main, « escalade » n'écrit plus sans la case « copie ».
- À venir : refuges ajoutés par les utilisateurs (« à confirmer », puis confirmés par les autres) : pas concerné, ce sont des données de comptes (Firestore). La recherche de doublons lit les copies `abris` et `c2c` déjà faites.
- À venir, lieux à voir : **concerné**. La partie `ski` écrit aussi `lieux/` (mêmes extraits, aucun téléchargement de plus), même format. À relancer après la publication ; avant, rien ne s'affiche.
- À venir, textes et tracés à VTT et à raquettes : **concerné**, même format. Le robot retire les derniers signes de mise en forme (`PARTAGE.sobre`) et laisse de côté quatre fiches dont le tracé n'a que son début. L'appli fait la même chose sur les copies actuelles : rien à relancer.
- À venir, ouvertures des pistes relevées quatre fois par jour : **concerné**. Le robot et l’appli se publient ensemble (l’ancienne appli jetait un relevé de plus de 90 min). `stations.json` gagne `lu`, même format. Après la publication, le lancer à la main : il annule de lui-même le passage en cours.
- À venir : toute l'Europe : **concerné**. Pistes, remontées et stations de tous les pays, sommets nommés, refuges et cabanes d'OpenStreetMap (nouveau dossier `abris/`), même format. Cartes nationales, pentes et bulletins sont lus en direct. À lancer à la main après la publication (partie `ski`), une à trois heures.
- À venir, parapente : **concerné**. Nouvelle partie « vol », dossier `vol/`, même format. À lancer à la main après la publication (quelques minutes) ; avant, aucun décollage ne s'affiche.
- À venir, reconnaître les sommets : **concerné**. La partie `ski` écrit aussi `cimes/` (sommets nommés, mêmes extraits, aucun téléchargement de plus), même format. À relancer après la publication ; avant, l'appli lit les sommets dans OpenFreeMap, moins complet.
- v87, itinéraires partagés avec un groupe, annonce d’un nouvel APK : pas concerné.
- v87, ski de piste : ouvertures lues dans 65 stations françaises au lieu de La Plagne seule : **concerné**. Le format de chaque fichier ne change pas, `stations.json` s’ajoute. À lancer à la main après la publication, sinon l’appli ne connaît que La Plagne.
- v86, raquettes : **concerné**. Nouvelle partie « raquettes », dossier `raquettes/`, même format. À lancer à la main après la publication (environ 25 min) ; avant, aucun itinéraire à raquettes ne s’affiche. Refuges « En ce moment » : **concerné**, la partie `c2c` copie en plus le champ `o` (dates de garde), même format, à relancer aussi. Bulletins d’avalanche en PDF : **concerné**, nouveau robot à part (`robot/bera.mjs`), copie quotidienne des 35 bulletins, à lancer une fois à la main après la publication. Position en direct, position des membres, pente du tracé et téléchargement : pas concerné.
- v85, textes de Camptocamp : **concerné**. `net` retire ce qui reste d'une mise en forme mal fermée (étoiles, soulignés, barres, cases vides, codes à la place d'un signe). Même format : la page nettoie aussi les textes déjà copiés, aucun passage à relancer. Calque « Avalanche par massif » : pas concerné, contours et bulletins sont lus en direct, un bulletin copié serait vite périmé. Profil par sport, page à tirer pour relire, chiffres du suivi, ouverture avec un réseau muet : pas concerné.
- v84 : challenges de groupe choisis par le créateur : pas concerné.
- v83 : activités depuis la carte, accès unique au profil, 1/25 000 en 3D, icône, graphique du suivi, satellite d’hiver : pas concerné.
- v82 : nouveau style, barre du bas, page profil, fiches et sauvegardes : pas concerné.
- v81 : avis des utilisateurs, compteur et suivi de l'utilisation : pas concerné.
- v80 : fiches d'alpinisme, d'escalade et de cascade qui coulissent sur téléphone : pas concerné.
- v80 : ordre des voies sans cotation dans les listes d’escalade : pas concerné.
- v79 : guidage à ski téléphone verrouillé, point de rendez-vous qui s'enlève : pas concerné.
- v79 : barre sous la recherche, pentes et refuges dans « Fond de carte », repères foncés : pas concerné.
- v79 : tracé des courses d'alpinisme sur la carte : **concerné**. Le champ `t` s'ajoute dans `courses/`, même format. Au premier passage, seules les fiches qui ont un tracé sont relues (environ 2 000). Lancer la partie « courses » après la publication ; avant, la fiche s'ouvre sans tracé.
- v78 : groupes personnalisés (photo, description, activités), temporaires ou permanents, archives : pas concerné, ce sont des données de comptes (Firestore).
- v77 : guidage « C'est parti », trajet entier à l'écran : pas concerné. Robot des ouvertures : **concerné**, un passage relit toutes les 10 min pendant 5 h 30 au lieu d'un passage par relevé. À lancer à la main après la publication.
- v76 : alpinisme : **concerné**. Nouvelle partie « courses » : descriptions (`courses/`) et toutes les courses par carreau (`sommets/`), fiches de Camptocamp. Les sorties publiées dans l'appli vivent dans Firebase, le robot n'y touche pas. À lancer à la main après la publication.
- v76 : cascade de glace et topos papier : **concerné**. Nouvelles parties « cascades » et « topos ». À lancer à la main après la publication, une partie à la fois.
- v76 : escalade : **concerné**. Nouveau travail « escalade », fichiers `grimpe/` et `voies/`. Même format. À lancer à la main après la publication.
- v76 : nouvelles couleurs (charte Cyan) : pas concerné.
- v75, VTT : **concerné**. Le robot copie aussi les itinéraires VTT décrits de Camptocamp (dossier `vtt/`), avec la partie `c2c`. À lancer une fois à la main après la publication.
- v75 : mises à jour Android qui restent en place, photos : pas concerné.
- v75 : notifications des sorties page fermée, annonce par message, invitation limitée dans le temps : pas concerné, ce sont des données de comptes (Firestore) et un script Google à part.
- v74 : « Aller à ski » : les pistes viennent de la copie mensuelle, format inchangé ; un robot à part recopie les ouvertures de La Plagne (voir plus haut).
- v74, toute la France : **concerné**. Zone élargie, deuxième extrait « France », objets communs aux deux extraits comptés une fois. Même format. Données déjà copiées le 24 décembre 2026.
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
