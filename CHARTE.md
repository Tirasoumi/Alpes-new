# Charte graphique de GROSSECARTE

Charte en cours : **CYAN** (`charte/cyan.json`), demandée par Thibault le 25 décembre 2026 : « reprendre le thème de FATMAP, surtout les couleurs ». Elle remplace la charte rouge (`charte/grossecarte.json`), gardée pour pouvoir y revenir. Couleurs relevées sur les maquettes du designer de FATMAP (2014 à 2020) : cyan `#00b5ea`, bleu canard `#118db1` (assombri en `#0f7b9c` pour le bandeau, sinon le texte blanc y est mal lisible), bleu pétrole `#052732`, cyan pâle, blanc et gris clairs.

## Couleurs

- **Le gros du thème est blanc.** Textes et icônes en bleu pétrole (`#052732`), fonds secondaires en gris très pâle.
- **Une seule couleur vive : le cyan** (`#00b5ea`, `--act`), pour l'action principale et ce qui est allumé. Le texte posé dessus est bleu pétrole (`--suract`), jamais blanc : le blanc y est illisible au soleil. Pas de deuxième accent.
- Le cyan est trop clair pour écrire sur du blanc : les liens et les textes actifs prennent le bleu canard foncé (`--lien`), le bandeau du profil le bleu canard (`--ban`).
- **Choisi n'est pas action.** Dans un panneau, ce qui est choisi (onglet, activité, réglage) est cyan pâle, avec texte et filet bleu canard. Le cyan plein est gardé pour l'action principale et pour ce qui est allumé sur la carte.
- **Les outils de la carte** (fond de carte, massifs, zoom, 3D, position) sont blancs le jour, bleu pétrole la nuit : choix de Thibault le 25 décembre 2026, plutôt que les boutons noirs de FATMAP.
- Une exception, jamais décorative : le rouge, réservé à ce qui supprime (`--danger`) et à la flamme du chauffage (`--feu`).
- Le tracé est le même jour et nuit.
- **À toi ou à la carte.** Ce qui appartient à l'utilisateur (tracé, enregistrement, itinéraires et points enregistrés, dossiers) est d'une couleur claire bordée de sombre (`--bord`). Les pistes et les itinéraires connus sont foncés, bordés de blanc. Un dossier ne reprend jamais une couleur de piste.
- **Les repères de la carte** (refuges, sommets et départs de courses, voies, cascades) sont foncés, bordés de blanc, comme les pistes : bleu canard foncé (`--repere`). Le filet de leur étiquette suit le thème (`--lien`) : le même bleu le jour, plus clair la nuit. Un refuge ajouté par un utilisateur porte un petit « + » rond, de la même forme que le « ? » ; tant qu'il est à confirmer, il est pâle et entouré de pointillés. Un refuge connu d'OpenStreetMap seulement porte un petit « ? » : on ne sait pas s'il est gardé ; de loin, son rond est celui d'une cabane. Une cabane sans gardien est bleu pétrole (`--bord`), un gîte gris bleu (`--gite`). Le rond d'un refuge gardé est aussi plus gros. Seule exception : fermé, détruit ou à confirmer, le repère est pâle. Jamais en cyan : ce serait un point de l'utilisateur.
- **Les lieux à voir** (points de vue, cascades, lacs…) sont des ronds à icône aux couleurs du thème, sans filet, plus discrets que les refuges et les courses, qui passent toujours devant. Rien avant le zoom 11, puis les plus connus d'abord. Allumés au départ, ils ne comptent pas dans le nombre de « Fond de carte ».
- **Itinéraires connus**, une couleur par réseau : violet pour le ski de rando, orangé à pied, bleu à vélo, vert à VTT, vert canard (`#006a6a`) à raquettes.
- Option « Montrer la pente sur le tracé », choisie par Thibault le 24 décembre 2026 : bleu nuit en descente, rose à plat, rouge en montée (`pente_trace`), sur le tracé. Éteinte au départ ; elle ne règle que la carte, le profil d'une fiche est toujours en couleur (29 décembre 2026). L'échelle suit l'activité, pour que la couleur varie sur toute la montée : 20 % à vélo, 40 % à pied et à raquettes, 60 % à ski, en alpinisme et en cascade de glace. Le tracé est alors un peu plus épais, avec un large bord blanc : les couleurs foncées restent visibles sur le rocher et la forêt.
- **Revêtement et types de voies** (`voies`) : ardoise et gris bleu pour les routes, brun et ocre pour les chemins, vert d'eau pour les pistes cyclables, prune hors des chemins connus. Sur le tracé ouvert et son profil, à la place de la pente, seulement si on le demande, avec la légende au-dessus du profil.
- Les couleurs imposées par la carte (pistes, pentes, avalanche, itinéraires connus) restent les leurs et ne servent qu'à ça.

## Formes et écrans

- **Icône de l’appli** (`atelier/icones/logo.svg`, images refaites par `outils/logo.py`) : la Grande Casse, neige blanche d’un côté, ombre bleue de l’autre, et une trace de ski cyan entre les deux, sur bleu pétrole. Choix de Thibault, 25 décembre 2026.
- **Style « Relief »**, choisi par Thibault le 25 décembre 2026 parmi dix, puis ses huit améliorations :
  1. **Carte dégagée** : la recherche seule en haut, une seule pastille « Activités » avec son menu (les siennes, puis « Autre activité » ; sans aucune, elle dit « Choisir mes activités » et les montre toutes), les outils dans une colonne à droite, et en bas une barre de quatre : Explorer, Tracer, Enregistrer, Profil. Le profil ne s’ouvre que par la barre du bas, où le portrait remplace la silhouette (demande de Thibault : un seul accès). Un nombre sur « Fond de carte » dit combien de calques sont allumés.
  2. **Fiche en trois hauteurs** (réduite, moitié, plein écran) : le nom, trois grands chiffres et « Démarrer » d'abord, les détails ensuite. Un itinéraire a quatre chiffres (distance, temps, montée, descente), puis son profil toujours coloré par la pente, avec refuges, cols et sommets posés dessus, et trois onglets : Détails, Passages, Photos (demande de Thibault, 29 décembre 2026 : « aussi pratique » que komoot).
  3. **Fond de carte** : trois grandes images, les calques en interrupteurs, le choix pays par pays replié.
  4. **Enregistrement** : l'altitude en très grand, une grande « Pause ». Bouger la carte le réduit. Une altitude inconnue est dite, jamais remplacée.
  5. **Profil** : deux temps. D'abord un accueil plein écran : ce qui a été monté depuis le 1er septembre avance en cyan sur la crête de la Grande Casse (3 855 m, choix de Thibault), le reste du chemin en pointillé blanc, et une phrase dit ce qui reste. La montagne garde ses couleurs : la colorier a été refusé (« bizarre »). Puis, en faisant défiler, le profil glisse par-dessus : portrait, trois chiffres, dernière sortie en photo, sorties d'avant, menus. Le trait est une jauge, jamais une position ni une altitude : dire « grimpés sur 3 855 », pas « tu es ici » (refusé). Remontées mécaniques jamais comptées. **Un sport à la fois** (choix de Thibault, 26 décembre) : des pastilles en haut, le sport le plus pratiqué des 30 derniers jours d’abord ; chaque sport a son grand chiffre (montée, descente, distance, mètres grimpés ou sorties), que chacun remplace en le touchant. Le trait mène à la Grande Casse en mètres, aux 720 km de la route des Grandes Alpes à vélo, aux 165 km environ du tour du Mont-Blanc à pied, aux 1 000 m de la Directe américaine aux Drus en escalade (son idée) ; sans repère honnête, pas de trait. La pastille du sport choisi est en cyan plein, posée sur la photo : c’est la maquette qu’il a choisie, seule exception à « choisi n’est pas action ».
  6. **Sauvegardes en images** : une petite carte par itinéraire, un œil pour le montrer ou le cacher.
  7. **Un tracé à la fois** : l'itinéraire ouvert ressort, départ et arrivée marqués ; les autres pâlissent. À ski, le départ est une épingle verte et l'arrivée une épingle en damier, par-dessus tout le reste : choix de Thibault le 28 décembre 2026.
  8. **Messages discrets** : une ou deux lignes aux couleurs du thème, au-dessus de la barre, qu'un doigt écarte.
- Une fiche collée au bas de l'écran a ses deux coins du haut arrondis à 22. Les traits de 3 et 5 ne servent qu'aux tracés des petites cartes.
- Autres arrondis : 12 pour les cartes, 16 pour les blocs, 8 à 14 pour les boutons selon leur taille, pilules pour les boutons de la carte.
- Le profil est vivant : le trait avance sur la crête à l'ouverture, les sorties sont en photos. Une page grise ou plate a déjà été refusée (« trop fade »).

- **Reconnaître les sommets** (dernier bouton de la colonne) : plein écran, l'appareil photo ou l'horizon dessiné. La ligne d'horizon est blanche bordée de sombre sur la photo ; les sommets sont des repères foncés bordés de blanc, leurs noms des étiquettes aux couleurs du thème. Les noms se calent seuls sur les crêtes de l'image ; l'encadré du bas dit s'ils le sont. Un nom choisi est cyan pâle ; le sommet verrouillé comme repère est cyan plein, son point entouré d'un anneau. Pour le viser, un rond blanc bordé de sombre au milieu de l'image.

## Jour et nuit

- Toutes les couleurs de l'interface passent par des variables (`--bg`, `--ink`, `--act`…) définies dans `:root` pour le jour et `:root.nuit` pour la nuit. Un écran nouveau n'écrit jamais une couleur en dur : il reprend une variable. Seule exception : le texte et les voiles posés sur une photo (accueil du profil, petites cartes), blancs sur bleu pétrole de jour comme de nuit, parce que la photo ne change pas.
- La carte garde ses couleurs. Ce qui est posé dessus (tracé, pistes, points) est donc le même jour et nuit.
- L'utilisateur choisit dans Profil, Réglages : Automatique (selon le soleil au centre de la carte), Jour ou Nuit.
- Tout changement visible se vérifie dans les deux versions.

## Icônes : deux familles, chacune à sa place

- **Pleines** (`AD('nom')`, `i-…`) pour la montagne : activités, sommets, refuges, remontées, équipements, et les boutons posés sur la carte. Deux tons de bleu pétrole, dessinées entre 4 et 44 sur une grille de 48 : rien ne dépasse.
- **Au trait** (`AD('nom','t')`, `t-…`) pour les menus : profil, réglages, barre du bas, recherche. Trait de 2 sur une grille de 24, d'une seule couleur.
- Le cyan dans une icône pleine porte un sens (tracé, position, fenêtre d'un refuge gardé), jamais une décoration.
- Un symbole simple (étoile, roue) est d'un seul ton et bien centré. Un objet réel est dessiné d'après un objet réel (piolet, skis, chaussure).
- Sources : `atelier/icones/dessins.py` (pleines) et `trait.json` (au trait). La planche `charte/icones.svg` est fabriquée.
- Les signes d'interface (fermer, retour, valider, corriger, annuler) restent au trait de 2, à la couleur du texte.

## Règles communes

1. **La carte d'abord.** L'interface ne reprend jamais une couleur qui veut dire quelque chose sur la carte. Les couleurs de `charte/imposees.json` (pistes, danger d'avalanche, itinéraires, relief) ne servent qu'à leur usage.
2. **Un seul accent**, le cyan. Un seul grand bouton cyan plein par écran, celui de l'action principale.
3. **Icônes** : deux familles, chacune à sa place, décrites plus haut. Une icône seule a toujours un nom (`aria-label`). Pas d'émoji, pas d'icône d'une autre famille.
4. **Au doigt, avec des gants** : 44 px au moins pour tout ce qui se touche, 48 px et plus pour les actions principales.
5. **Lisible en plein soleil** : contraste de 4,5 au moins pour le texte, 3 à partir de 24 px. Jamais de texte sous 12 px, sauf les mentions légales de la carte et l'échelle.
6. **Textes** : français, tutoiement, une majuscule seulement en début de phrase, verbe précis sur les boutons (« Enregistrer », pas « OK »).
7. **Deux états distincts** : ce qui est actif se voit à la forme ou au fond, pas seulement à la couleur.
8. **Même rôle, même forme** : une fiche se ferme toujours par la même croix, dans un rond gris de 44 px en haut à droite, une page par la flèche en haut à gauche.

## Contrôle

- `python3 outils/charte.py` compare la page aux valeurs permises. Il tourne à chaque fabrication et à chaque envoi sur GitHub ; un écart arrête tout.
- L'agent `charte` (`.claude/agents/charte.md`) relit ce qu'un script ne voit pas : dessin des icônes, hiérarchie, contraste réel, cohérence entre écrans.
- Changer la charte se fait ici et dans `charte/*.json`, jamais en contournant le contrôle.
