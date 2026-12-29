# GROSSECARTE : à lire avant de travailler

Appli de carte des Alpes (France, Suisse, Italie) pour Thibault et quelques amis, dans l'esprit de Fatmap. Une page web unique, installable, et la même page dans une appli Android.
Thibault n'est pas développeur : lui répondre en français, en le tutoyant, court, le résultat d'abord, sans jargon.

## Ses règles

1. **La webapp d'abord.** Tout se valide sur https://tirasoumi.github.io/Alpes-new/. Ne jamais fabriquer, signer ou envoyer un APK sans son accord explicite. Le lien public des amis (branche `apk`) ne change qu'avec son accord.
2. **Le robot des données suit.** À chaque nouveauté, se demander si le robot est concerné, l'adapter, puis mettre à jour `robot/CONNAISSANCES.md`.
3. **La charte est contrôlée.** Lire `CHARTE.md` avant tout changement visible, et faire relire par l'agent `charte`.
4. **Il choisit.** Pour un changement de goût (couleurs, icônes, formes), proposer deux ou trois versions qu'il peut essayer dans l'appli.

## Comment travailler

- **Il donne un but, pas une recette.** Aller jusqu'au bout sans lui faire valider chaque étape. Choisir ce qui se défait facilement et dire ce qu'on a choisi ; lui demander seulement ce que ses règles réservent à son accord, ou ce qui change le but.
- **Voir grand.** Un bug signalé : chercher sa cause et ses semblables dans l'appli, pas seulement l'endroit montré.
- **Lire les principes avant de concevoir** : `PRODUIT.md` (ce que l'appli veut être, vitesse en chiffres), `CHARTE.md` (apparence), `SECURITE.md` (ce qu'on protège, de qui).
- **Vérifier soi-même, de bout en bout**, avec le skill `verifier`, avant de dire que c'est fini.
- **Relire le code** avec `/code-review medium` avant de passer sa branche au fil Publication ; `high` pour les comptes, les règles ou la mise à jour.
- **Montrer plutôt qu'expliquer** : une image ou un schéma pour un choix ou un fonctionnement compliqué.

## Où est quoi

| Dossier | Contenu |
| --- | --- |
| `atelier/page/` | **la source de la page**, découpée par sujet. C'est ici qu'on travaille |
| `atelier/icones/` | dessins des icônes : pleines (`dessins.py`) et au trait (`trait.json`) |
| `atelier/tests/` | tests dans un vrai navigateur, serveurs factices ; `commun/` accepte d’avance l’avertissement de départ (`AVERTI=0` pour le voir) |
| `mentions.html`, `confidentialite.html` | mentions légales et conditions, données personnelles. À tenir à jour avec chaque source, hébergeur ou donnée nouvelle |
| `src/calc.js` | calculs partagés, y compris en arrière-plan |
| `src/partage.js` | code commun à l'appli et au robot |
| `src/filtre-photos.js` | examen des photos sur l'appareil, donne `filtre-photos.js` |
| `regles/firestore.rules` | droits de la base, à recopier dans Firebase avec son accord ; essayés par `atelier/tests/regles.mjs`, `groupes.mjs`, `sites.mjs` et `mesures.mjs` |
| `src/cloud.js`, `src/native.js` | comptes (Firebase) ; fonctions propres à Android |
| `notifications/` | script Google qui envoie les notifications ; à recopier dans le compte de Thibault après chaque changement ; essayé par `atelier/tests/notifications.mjs` |
| `robot/`, `.github/workflows/robot.yml` | copie mensuelle des pistes, refuges et courses |
| `robot/bera.mjs`, `.github/workflows/bera.yml` | copie quotidienne des bulletins d'avalanche (PDF de Météo-France) ; essayé par `atelier/tests/robot-bera.mjs` |
| `app/` | enveloppe Android (Capacitor). `Appareil.java` : notifications, ouverture par une annonce ou un GPX ; `Messages.java` : annonce des sorties ; `Partage*.java`, `Envoi.java` : position partagée ; `Barometre.java`, `Sante*.java`. `.github/workflows/android-controle.yml` compile et contrôle chaque branche, sans APK |
| `index.html`, `version.json`, `charte/icones.svg` | **fabriqués** : ne jamais les modifier à la main |

Les fichiers de `atelier/page/` sont mis bout à bout dans l'ordre de leurs noms : un seul script, tout est partagé entre eux. Un nom déclaré deux fois casse la page.

| Fichiers | Sujet |
| --- | --- |
| `00`, `01-style.css`, `02-corps.html` | thème jour et nuit, styles, structure de la page |
| `10`, `11`, `12` | sources des cartes, carte 2D, vue 3D |
| `13` | compter l’utilisation : annonce, message quotidien, refus. Avec le pseudo si la personne l’accepte (`suivis` dans la base). Une fonction nouvelle : `MESURE.vu('nom')`, puis son nom dans `46-suivi.js` et dans les règles |
| `14` | ma position en direct : tout ce qui reçoit une position passe par `ICI.poser` ; `ICI.une` pour un départ |
| `20`, `21` | tracer un itinéraire ; itinéraires connus |
| `30`, `31` | copie du robot ; ski, pistes, remontées |
| `32`, `34` | refuges (`SAISONS` lit les dates de garde, essayé par `atelier/tests/saisons.mjs`) ; onglet Communauté (passages publiés, règlement, filtres, modération) |
| `34-sites` | refuges ajoutés par les utilisateurs (`SIT`) : preuve d’être sur place, doublons, retours « Je l’ai vu » et « Introuvable », niveaux ; clé `u<identifiant>` dans `REF` ; droits essayés par `atelier/tests/sites.mjs` |
| `33` | calques et activités |
| `35` | groupes d'amis : créer (temporaire ou permanent), personnaliser (photo, description, activités), archiver, inviter, rejoindre, gérer, quitter |
| `36` | position partagée avec un groupe, membres sur la carte |
| `37` | classement d'un groupe : résultats par activité et par jour, séjours, trophées ; aucun classement en alpinisme (choix de Thibault) ni en cascade de glace |
| `39` | sorties proposées à un groupe : rendez-vous, réponses, annonce aux membres |
| `39-traces` | itinéraires partagés avec un groupe par le créateur et les administrateurs (trente au plus) ; le tracé envoyé et relu passe par `SOR.texteTrace` et `SOR.lireTrace` |
| `45` | notifications des sorties, page fermée : choix par groupe, inscription de l'appareil |
| `38` | pseudo et photo du compte : choix à la création, modification, haut du profil |
| `38-tiroir` | fiche qui coulisse sur téléphone (réduite, moitié, plein écran) : `TIR.mettre()` après avoir rempli et montré `#kl` |
| `38-topos` | topos papier, commun à l’alpinisme, l’escalade et la cascade : `TOPO.bloc(numéro)` se pose dans une fiche |
| `39` | aller à ski : trajet par pistes et remontées, styles (rapide, max d'une couleur, max de descente), guidage « C'est parti », ouvertures du jour |
| `39-alpinisme` | choisir une course, refuges de départ et sommets, fiche avec description, horaire (sorties publiées : `34`) |
| `39-glace` | cascade de glace : choisir une cascade, secteurs sur la carte, fiche avec danger et description (sorties publiées : `34`) |
| `39-parapente` | décollages, idées de hike & fly, montée à pied jusqu'au décollage, speed riding cité par la FFVL (jamais déduit) ; seule la montée à pied compte (`enVol` dans `42`) ; aucun classement |
| `39-escalade` | falaises, grandes voies et blocs : carte, choix d'une voie, fiches, « Ma séance » (privée) ; aucun classement |
| `41-montre` | sorties de la montre lues dans Santé Connect (`Sante.java`, Android 14 et plus) : à ajouter une par une dans « Mes sorties », jamais dans un classement |
| `41-saison` | accueil du profil : la montée de la saison avance sur la crête de la Grande Casse ; portrait, chiffres, dernières sorties. Image refaite par `outils/grandecasse.py` |
| `40` à `43` | points, journal, enregistrement GPS, itinéraires enregistrés, profil |
| `43-garmin` | `EXPORT.ouvrir` : écran « Exporter » par lequel passe tout GPX de l’appli (`gpx()`), choix selon l’appareil (« Ouvrir avec » sur le nouvel APK, partage, téléchargements, étapes pour une montre Garmin) ; un seul choix possible : le fichier est téléchargé aussitôt. Profil, « Appareils et applications ». Heures d’une sortie enregistrée : `h` dans `data`, une par point |
| `43-preparer` | préparer depuis la fiche d'un itinéraire : remarques gardées du tracé (`PREP.reserves`), météo du point haut, avalanche, horaire, sortie de groupe |
| `46` | « Mes pays » : pays affichés ; contours dans `europe.json`, lu quand un de ces pays est choisi, refaits par `outils/europe.py` |
| `43-fiche` | fiche d’un itinéraire (`FT`) : onglets Détails, Passages, Photos ; repères du profil ; revêtement et types de voies, couleur sur la carte ; gardé dans `alpes.fiches` ; essayé par `t135.py` |
| `44` | mise à jour de l’appli Android depuis le site |
| `46` | suivi de l’appli (administrateur), avis des utilisateurs et réponses, page « Compter mon utilisation » |
| `50`, `51` | guides Camptocamp ; avalanche : bulletin d’un massif, calque des massifs (`BER`) |
| `52` | tirer vers le bas pour relire une page qui lit des données en ligne : sa clé va dans `OUI` |
| `53` | reconnaître les sommets : appareil photo ou horizon dessiné, boussole, angle de vue de l'objectif mesuré en tournant (`angle`), calage automatique sur les crêtes de l'image (`caler` dans `src/calc.js`, essayé par `t136.py`), au doigt ou sur un sommet verrouillé. Ce qui se voit est calculé dans `src/calc.js` (`horizon`, `enVue`) ; noms dans `cimes/` (robot) |
| `54-retour` | bouton retour : `RETOUR` tient le chemin des écrans. Une fiche nouvelle dans `#kl` : `FICHE=[clé, de quoi la rouvrir]` juste après `panel('')`. Une carte qui part ailleurs : `partirVers()` avant. Une page ou un panneau nouveau : l’ajouter aux couches de ce fichier. Essayé par `t123.py` |
| `55` | lieux à voir (points de vue, cascades, lacs…) : apparaissent en zoomant, allumés au départ ; rangés par `robot/lieux.mjs` |
| `60`, `61` | import GPX, compte |

## Fabriquer, tester, publier

- `atelier/fabriquer.sh` fabrique `index.html` et contrôle la syntaxe, la charte et le robot. Il refuse en cas d'écart : corriger la cause, jamais le contrôle.
- `atelier/tests/lancer.sh` lance tout, trois tests à la fois (5 à 15 min selon la machine, à lancer en arrière-plan) ; `atelier/tests/lancer.sh 46 53` seulement quelques tests. Chaque test doit finir par `errors []`. Ajouter un test pour chaque nouveauté.
- `python3 atelier/tests/vitesse.py` mesure l’ouverture de l’appli et la compare aux objectifs de `PRODUIT.md` (40 s). À lancer avant chaque publication.
- `maplibre-gl.js` est MapLibre 5.24.2 avec une correction à nous (chercher « GROSSECARTE » dedans, essayée par `t102.py`) : la refaire si on le met à jour.
- Nouvel APK (seulement si Thibault le demande) : augmenter `niveau` dans `src/native.js` avant de le fabriquer, à chaque fois. Une fois l’APK sur le lien des amis, avec son accord, et pas avant : mettre ce niveau, la taille et ce qu’il apporte dans `atelier/apk.json`, puis publier. L’appli affiche alors « Nouvelle APK à installer ».
- `.github/workflows/essai-maj.yml` (à lancer à la main) installe l’APK des amis sur un Android simulé, met à jour, ferme et rouvre l’appli. À lancer sur la branche avant de publier un changement de `44-mise-a-jour.js` ou `src/native.js`. `atelier/tests/native-apk82.js` est la partie Android de cet APK, avec son défaut connu.
- `python3 atelier/tests/ecrans.py nuit` (serveur sur le port 8124) photographie tous les écrans. Tout changement visible se regarde en jour et en nuit.
- À chaque publication : augmenter la version dans `sw.js` **avant de fabriquer** (`version.json` en dépend, et l’appli Android s’en sert pour se mettre à jour : envoyer les deux ensemble), écrire ses nouveautés dans `atelier/nouveautes.json` (une à quatre, chacune avec un titre et une explication simples : titres avant l’installation, explications après, dans l’appli Android ; la fabrication refuse sans elles), la reporter dans `robot/CONNAISSANCES.md` avec une ligne au journal, tenir à jour `README.md` et `confidentialite.html`.

## Travailler à plusieurs fils

- Un fil = un sujet = une branche partie de `main`, par exemple `ski/legende` ou `refuges/avis`. Rester dans les fichiers de son sujet. Pour les styles, regrouper ses règles à la fin de `01-style.css` sous un titre à son nom.
- Ne pas envoyer `index.html`, `version.json` ni changer `sw.js` depuis une branche : c'est ce qui crée des conflits.
- **Un seul fil publie**, « Publication » : il réunit les branches dans `main`, fabrique, lance tous les tests, augmente la version et vérifie la page en ligne. Publier sur `main`, c'est mettre en ligne aussitôt.
- Finir un fil par trois lignes : ce qui a changé, ce qui a été testé, ce qui reste.

## Limites à respecter

- Ne jamais écrire dans ce dépôt public une clé, un mot de passe ou une donnée d'utilisateur. La clé qui signe l'APK (`alpes.p12`) est gardée par Thibault, hors de GitHub.
- La connexion Google et les mots de passe sont toujours tapés par lui.
- Les règles de la base Firestore ne changent qu'avec son accord.
- Sources gratuites et partagées : une demande à la fois, garder les réponses sur l'appareil, citer les licences.
- Montagne et sécurité : ne jamais inventer une donnée (pente, passage, équipement, risque d'avalanche). Dire ce qu'on ne sait pas.
