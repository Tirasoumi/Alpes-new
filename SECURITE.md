# Sécurité de GROSSECARTE

À lire avant de toucher aux comptes, aux règles de la base, à ce que publient les utilisateurs, à la mise à jour ou au robot. Dire ce qui compte évite d'oublier le grave, et de tout bloquer pour rien. Ce fichier est public : on n'y écrit ni faille ouverte, ni secret. Une faille se dit à Thibault dans son fil.

## Ce qu'on protège, du plus au moins grave

1. **La sécurité en montagne.** Une donnée fausse présentée comme sûre peut blesser.
2. **Où sont les gens.** Position partagée, sorties, itinéraires, photos géolocalisées.
3. **Les comptes et données privées** : `users/{uid}`, groupes, « Ma séance », e-mail, nom et photo Google.
4. **Ce qui s'installe chez les amis** : clé de signature de l'APK, mise à jour depuis le site, branches `main` et `apk`.
5. **Ce qui est publié** : passages, sorties, avis, photos. Contenu illégal, vol de pseudo, abus de signalements.
6. **Les services gratuits** : ne pas les surcharger, ne pas épuiser le quota Firebase.

## De qui on se méfie

- Un utilisateur connecté qui appelle la base sans passer par l'appli. **La page ne protège rien : seules les règles Firestore protègent.**
- Un ancien membre d'un groupe, ou quelqu'un qui a reçu un vieux lien d'invitation.
- Tout texte venu d'ailleurs : pseudo, avis, nom de groupe, GPX, adresse du lien, fiche Camptocamp, Refuges.info ou OpenStreetMap.
- Quelqu'un qui lit ce dépôt : tout y est public.

## Règles

- Tout nouveau champ de la base a sa règle (qui, forme, taille) et un essai qui montre le refus. Les règles en service ne changent qu'avec l'accord de Thibault.
- Tout texte venu d'ailleurs est neutralisé avant d'entrer dans la page. Le tester avec `<b>x</b>`.
- Photos : examinées, réduites et sans position GPS **avant** l'envoi.
- Position : la dernière seulement, avec une heure de fin contrôlée par les règles.
- Suivi d'utilisation : jamais de compte, de lieu ni d'heure.
- Jamais dans le dépôt : clé de signature, mot de passe, identifiant de modérateur, donnée d'utilisateur.
- Une nouvelle donnée, source ou un nouvel hébergeur : mettre à jour `confidentialite.html` et `mentions.html`.

## Ce qui n'est pas un problème

- La configuration Firebase visible dans la page : elle est publique par nature.
- Le code lisible par tous.
- Les données factices des tests.
- Un utilisateur qui modifie la page sur son propre appareil, tant que les règles refusent ce qu'il envoie.
