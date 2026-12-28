# GROSSECARTE

Carte topographique de toute la France (Corse comprise) et des Alpes suisses et italiennes : IGN en France, swisstopo en Suisse, OpenTopoMap en Italie et du côté espagnol des Pyrénées.

- Carte au 1/25 000. En dézoomant, des cartes à plus petite échelle prennent le relais automatiquement. En 3D, le 1/25 000 reste affiché jusqu’à l’horizon (France et Suisse).
- Pentes IGN (France uniquement, dans « Fond de carte »), recherche de lieux, position GPS.
- Activité demandée pour chaque itinéraire (à pied, trail, alpinisme, cascade de glace, vélo de route, gravel, VTT, ski de rando, autre) : le tracé suit le réseau adapté. Le ski de rando suit les tracés publiés par l'IGN et swisstopo, dont la couverture est partielle ; ils ne disent rien du danger d'avalanche.
- Tracé libre : si le réseau de l'activité ne mène pas au point, l'appli prend les sentiers d'été, puis calcule un passage sur le relief (tirets). Un itinéraire connu écarté est proposé, pas imposé. Le mode « Hors sentier » force le calcul sur le relief ; il ignore barres, crevasses et torrents.
- Dossiers communs aux points et aux itinéraires : à la couleur du dossier sur la carte, affichables séparément, exportables en un seul GPX.
- Modification : maintenir un point puis le glisser, le maintenir plus longtemps sans bouger pour le supprimer, toucher le tracé (ou le maintenir et glisser) pour ajouter une étape.
- Fonds choisis pays par pays (France, Suisse, Italie, Espagne et Andorre) : cartes (IGN, swisstopo, OpenTopoMap), satellite d'été (photos IGN, Swissimage, Sentinel-2 en Italie), satellite d'hiver (neige vue par Sentinel-2).
- Vue satellite et vue 3D (MapLibre GL JS, licence BSD) avec noms des sommets et des refuges. Images : IGN, swisstopo, Sentinel-2 cloudless par EOX (CC BY-NC-SA) en Italie. Noms : OpenFreeMap, OpenMapTiles, OpenStreetMap.
- Relief 3D d'après le LiDAR HD de l'IGN en France.
- Fond « Satellite hiver » : la vraie image Sentinel-2 (10 m par point), en plein hiver (février à avril) ou la plus dégagée de ces 45 derniers jours, ombres éclaircies, sans neige calculée ni photo d'été. De près et en France seulement, les formes du terrain mesurées au laser (IGN LiDAR HD) précisent arêtes et couloirs : elles montrent le sol, pas l'enneigement. La date affichée est celle du centre de l'écran. Il ne couvre que les Alpes : ailleurs, ce fond montre les photos aériennes d'été.
- Itinéraires connus tracés sur la carte et en 3D à partir du zoom 12 : les toucher ouvre leur fiche (départ, arrivée, lieux traversés, point haut, profil, temps estimé, difficulté, balisage ; orientation et raideur pour le ski ; présentation Wikipédia quand elle existe) et permet de les ajouter à ses itinéraires.
- Les calculs lourds (satellite hiver, relief 3D, hors sentier) sont dans `src/calc.js`, exécutés en arrière-plan ; les tuiles calculées sont gardées sur l'appareil (1 500 au plus).
- Journal de bord : pour chaque itinéraire enregistré, noter une sortie (date, état général, conditions du terrain, altitude de la neige, une remarque). Gardé avec l'itinéraire.
- Activité « Ski » : stations de ski, puis pistes (couleur, nom) et remontées mécaniques (icône par type, nom) en zoomant, en 2D et en 3D. Toucher une piste ou une remontée la centre, estompe les autres et donne altitudes, longueur, dénivelé, pentes, places, durée, débit, ainsi qu'un profil à parcourir du doigt (un repère suit sur la carte). Données OpenStreetMap, lues dans la copie mensuelle du robot ; si elle manque, sur le serveur Overpass public (overpass-api.de), une demande à la fois : stations à 20 km autour du centre (dès le zoom 9), pistes autour du centre (dès le zoom 12).
- « Aller à ski » (bouton Tracer, quand le ski est choisi dans « Activités ») : le trajet le plus rapide par pistes et remontées, sans dépasser la couleur choisie, calculé sur l'appareil. D'autres trajets sont proposés à côté : max de bleues, de rouges, de noires ou de descente, en une fois et demie le temps du plus rapide, plus 10 min. « C’est parti » guide ensuite étape par étape avec le GPS, écran allumé (dans l'appli Android, téléphone verrouillé aussi : la consigne s'écrit dans une notification, sans voix). Depuis la fiche d'une piste ou d'une remontée, « Se rendre au départ » lance aussitôt ce guidage. En route : nouveau trajet si on s’écarte, ou si la station ferme une étape à venir. À La Plagne, il tient compte des pistes et remontées fermées et de leurs horaires, d'après le bulletin public de la station recopié par le robot (`robot/ouvertures.mjs`, toutes les 10 min environ en saison). Ailleurs, ou si le relevé est trop ancien, l'appli dit que les ouvertures sont inconnues.
- Calque « Refuges.info » (éteint par défaut, dans « Fond de carte ») : refuges gardés, cabanes et gîtes lus sur l'API publique de refuges.info, par carreaux d'un demi-degré gardés sept jours. Toucher une icône ouvre la fiche : état, places, site officiel (sinon la page Refuges.info), pictogrammes des équipements en gardiennage et hors gardiennage (champs du site et mots repérés dans la fiche), refuge d'hiver, sommets et itinéraires connus autour, liste des courses de Camptocamp depuis le refuge par activité (copie du robot, CC BY-SA 3.0), liens vers les autres courses du secteur, accès, contact, remarques, photos et commentaires. Données CC BY-SA, © Les contributeurs de Refuges.info, auteurs cités sous chaque photo et commentaire.
- Enregistrement GPS d'une sortie (bouton +) : temps, distance, dénivelé et vitesse en direct, pause, reprise après coupure. Sur Android, service au premier plan (`@capacitor-community/background-geolocation`) : le suivi continue écran éteint. Dans un navigateur, l'écran doit rester allumé. À la fin : statistiques (vitesse max tenue 3 s, meilleurs temps par distance et par montée, descentes à ski), ressentis tout de suite ou plus tard, records personnels.
- Retour : le bouton retour du téléphone annule le dernier clic, dans l'appli comme dans le navigateur.
- Activités préférées, demandées à la première connexion et modifiables dans le profil : elles se choisissent sur la carte avec le bouton « Activités », avec leurs itinéraires connus (Waymarked Trails, IGN, swisstopo).
- Priorité au choix : meilleur temps, plus court ou moins de dénivelé positif. L'appli compare plusieurs tracés et garde le meilleur ; le temps affiché est une estimation.
- Fiche d'itinéraire : profil altimétrique à parcourir du doigt, temps estimé et hypothèses de vitesse, pente en couleur sur le tracé (option). Vélo sans moteur ou électrique, descente comptée à part en VTT, tronçons « Par la route » en VTT.
- Vitesses par activité réglables dans le profil (à plat, montée, descente), valeurs de base par défaut.
- Sans compte : 3 itinéraires et 9 points au plus, sur l'appareil. Au-delà, un écran propose la connexion Google.
- Recherche avec suggestions pendant la frappe : lieux, massifs, points et itinéraires enregistrés.
- Guides intégrés : débuter sur Camptocamp et comprendre les cotations. Textes des cotations résumés d'après Camptocamp, licence CC BY-SA 3.0.
- Itinéraires VTT décrits sur Camptocamp (copie mensuelle du robot, CC BY-SA 3.0) : tracé, cotations, description et remarques dans la fiche ; lien vers les sorties, qui ne sont pas copiées.
- Risque d'avalanche du massif au centre de la carte, d'après les bulletins officiels réunis par l'EAWS, avec liens vers le BERA de Météo-France. Calque « Avalanche par massif » (Fond de carte) : massifs colorés selon leur niveau, à plat et en 3D ; en toucher un ouvre son bulletin.
- Création d'itinéraire, aimanté au réseau de l'activité ou à main levée (un doigt dessine, deux doigts déplacent la carte), avec distance, dénivelé et export GPX.
- Bouton « Télécharger » (GPX) sur tout itinéraire qui a un tracé : itinéraires connus, avec toutes leurs parties et leur source, itinéraires enregistrés, courses d'alpinisme dessinées sur Camptocamp.
- Import de tracés GPX (bouton +) : nom, activité et dossier au choix, points du fichier compris, réexportables en GPX.
- Points personnels : appui long sur la carte, nom et note, export GPX. Sans compte, ils restent dans le navigateur.
- Fiche d'un refuge en deux onglets : « Infos », et « Communauté », où toute personne connectée publie son passage (équipement vu, avis, quatre photos). Règlement accepté à la première publication, mots et photos filtrés sur l'appareil (NSFWJS, licence MIT), passage masqué après trois signalements, contestation relue par un modérateur.
- Escalade : falaises, grandes voies et blocs sur la carte, avec leur nombre de voies ; choix par cotation, équipement et orientation ; fiche d'un site et d'une voie, longueur par longueur (texte des contributeurs de Camptocamp.org, CC BY-SA, copié par le robot) ; « Ma séance », carnet de voies visible de son auteur seul. L'appli ne sait pas si le rocher est sec ni si l'équipement a changé. Aucun classement.
- Alpinisme : bouton « Choisir une course » (cotation, terrain, dénivelé, orientation) ; la carte montre les refuges de départ et les sommets, avec leur nombre de courses, qu'elles partent ou non d'un refuge. Sur téléphone, les fiches et listes d'alpinisme, d'escalade et de cascade coulissent du doigt : réduites pour regarder la carte, à moitié, ou en plein écran pour lire. Quand Camptocamp a le tracé de la course (environ une sur cinq), il s'affiche seul sur la carte tant que la fiche est ouverte. La fiche donne la description de l'itinéraire (texte des contributeurs de Camptocamp.org, CC BY-SA, copié par le robot), un horaire écrit par l'utilisateur et gardé sur l'appareil, l'heure du lever du soleil, et un onglet « Sorties » où toute personne connectée publie sa sortie (résultat, conditions, matériel, récit, photos). Ni durée calculée, ni classement, ni avis de l'appli sur les conditions.
- Groupes d'amis (Profil, « Mes groupes ») : cent personnes au plus, pour un séjour ou à l'année, invitation par lien, QR code ou code à taper, renouvelable. Les membres y voient le pseudo et la photo de chacun. Le créateur nomme jusqu'à dix administrateurs. Ils personnalisent le groupe : photo, description, activités. Un groupe est temporaire (rangé dans les archives de chacun une semaine après son dernier jour) ou permanent ; ils peuvent l'archiver pour tous, et chacun peut le ranger pour soi.
- Sorties proposées à un groupe : activité, date, heure, rendez-vous sur la carte, itinéraire, ce qu'il faut prendre. Chacun répond « je viens », « peut-être » ou « non ». L'annonce paraît à l'ouverture de l'appli. Qui le veut reçoit aussi une notification page fermée, groupe par groupe (navigateur Android ou ordinateur, iPhone avec la page sur l'écran d'accueil ; pas encore dans l'appli Android).
- L'envoi des notifications est fait par `notifications/Code.js`, un script Google Apps Script recopié à la main dans le compte du propriétaire du projet Firebase. Il ne contient aucune clé.
- Position partagée avec un groupe : éteinte par défaut, un seul groupe à la fois, de vingt personnes au plus, arrêt automatique à 17 h 30. Dernière position seulement, jamais de trajet. Dans un navigateur, la page doit rester ouverte ; téléphone verrouillé, il faut l'appli Android. Ce n'est pas un outil de secours.
- Classement d'un groupe, propre à chaque activité (aucun en alpinisme ni en cascade de glace) : aujourd'hui, séjour ou mois, saison ou année, trophées du jour, séjours passés. Des chiffres seulement, tirés des sorties enregistrées au GPS ; jamais de tracé. Chacun peut ne pas compter, et le créateur du groupe choisit seul les challenges comparés (aucun dans un nouveau groupe) ; les membres voient qui a choisi.
- Utilisation comptée par l'appli elle-même : un message anonyme par appareil et par jour (fonctions ouvertes, version, nombre de jours depuis la visite d'avant, erreur survenue ou non, retour d'un nouveau après une semaine), plus un le premier jour si le nouveau s'est lancé, jamais de compte, de lieu ni d'heure ; annoncé avant le premier envoi, à refuser dans Réglages. « Donner mon avis » écrit à l'administrateur, qui peut répondre. « Suivi de l'appli », dans son profil, est réservé aux modérateurs.
- Compte facultatif (connexion Google, Firebase) : points et itinéraires synchronisés entre appareils. À la création, on choisit un pseudo, le même partout (groupes, avis sur les refuges), et une photo facultative vue des seuls membres de ses groupes ; les deux se changent dans Profil.
- Les cartes demandent une connexion : aucun fond n'est enregistré hors ligne.

Tout le code de l'appli est dans `index.html`. `firebase.js` regroupe la bibliothèque Firebase et `src/cloud.js` ; pour le reconstruire :

    npm install firebase esbuild qrcode-generator
    npx esbuild src/cloud.js --bundle --minify --format=iife --global-name=Cloud --target=es2020 --outfile=firebase.js

`filtre-photos.js` (examen des photos sur l'appareil, lu seulement à la première photo) se reconstruit de même depuis `src/filtre-photos.js` :

    npm install nsfwjs@4.3.0 @tensorflow/tfjs-core@4.22.0 @tensorflow/tfjs-layers@4.22.0 @tensorflow/tfjs-backend-webgl@4.22.0 @tensorflow/tfjs-backend-cpu@4.22.0 esbuild
    npx esbuild src/filtre-photos.js --bundle --minify --format=iife --global-name=FiltrePhotos --target=es2020 --define:global=globalThis --outfile=filtre-photos.js

La configuration Firebase dans `index.html` est publique par nature : l'accès aux données est limité par les règles Firestore (`regles/firestore.rules` : chacun ne lit et n'écrit que sous `users/{uid}`, sauf les passages publiés sur les refuges, lisibles par tous, et les groupes, lisibles par leurs membres). Le QR code des invitations est dessiné sur l'appareil par qrcode-generator (licence MIT).

Sources : © IGN, © swisstopo, © OpenTopoMap (CC-BY-SA), © contributeurs OpenStreetMap. Recherche : IGN, swisstopo, Open-Meteo, Photon. Sentiers : IGN, BRouter, Valhalla et OSRM (FOSSGIS). Ski de rando : IGN et Fondation Petzl, swisstopo et Club alpin suisse, OpenStreetMap. Relief : Terrain Tiles. Carte affichée avec Leaflet.

## Appli Android

Téléchargement : https://github.com/Tirasoumi/Alpes-new/raw/apk/GrosseCarte.apk

Le dossier `app/` contient le projet Capacitor. À chaque changement, GitHub compile un APK non signé (branche `a-signer`) ; la version signée est publiée dans la branche `apk`. Avec un secret `ANDROID_KEY`, la signature et la publication deviennent automatiques.

**Mise à jour sans APK** (Profil, Réglages, « Mettre à jour l’appli ») : l'appli compare sa `version.json` à celle du site, télécharge les fichiers changés, contrôle leur empreinte et ouvre la nouvelle page à l'essai. Si elle ne démarre pas, la page d'avant revient. À l'ouverture, un popup annonce chaque nouvelle version : « Télécharger » ou « Passer », avec les nouveautés écrites dans `atelier/nouveautes.json`. Juste après l'installation, un second popup les explique. Un nouvel APK reste nécessaire quand la partie Android change (`app/`, `src/native.js`) : augmenter alors `niveau` dans `src/native.js`, et `NATIF` dans `atelier/version.py` si la page en a besoin.

## Charte graphique

Charte « CYAN » (blanc, bleu pétrole, un seul cyan, d'après les couleurs de FATMAP), en jour et en nuit (Profil, Réglages : Automatique selon le soleil, Jour ou Nuit). Icônes dans `charte/icones.svg`. Polices Red Hat Text et Red Hat Display, licence SIL OFL 1.1, © Red Hat, Inc.

Règles dans `CHARTE.md`, valeurs permises dans `charte/`. `python3 outils/charte.py` contrôle la page : il tourne avant chaque fabrication de l'appli et l'arrête en cas d'écart. L'agent `.claude/agents/charte.md` relit le reste (icônes, contraste, zones à toucher, textes).

## Robot des données

Une fois par mois, `.github/workflows/robot.yml` copie les pistes de ski (OpenStreetMap) et les refuges, courses et itinéraires VTT (Camptocamp) sur la branche `donnees`. L'appli les lit de là, et retourne aux sources en direct si la copie manque. Tout est expliqué dans `robot/CONNAISSANCES.md`, à relire et à mettre à jour à chaque version : `python3 outils/robot.py` le vérifie.

## Modifier l'appli

La source est dans `atelier/page/`, découpée par sujet. `atelier/fabriquer.sh` fabrique `index.html`, `atelier/tests/lancer.sh` lance les tests. Tout est expliqué dans `CLAUDE.md`.
