# Principes de GROSSECARTE

À lire avant de concevoir une fonction. Ce sont les choix déjà faits par Thibault et écrits ailleurs dans le dépôt, réunis ici pour ne pas les redécider. Apparence : `CHARTE.md`. Sécurité : `SECURITE.md`.

## Pour qui

Thibault et quelques amis, qui préparent et font des sorties en montagne : marche, trail, vélo, ski, alpinisme, escalade, cascade de glace. Sur un téléphone, souvent dehors, avec un réseau faible.

## Ce qui guide un choix

1. **La carte d'abord.** Elle reste dégagée. Une fonction s'ouvre depuis la carte et y ramène.
2. **Ne jamais inventer.** Ni pente, ni passage, ni équipement, ni conditions, ni durée. Une donnée inconnue ou trop ancienne se dit. Un trajet calculé n'est pas présenté comme sûr.
3. **Aider, sans pousser au risque.** Aucun classement en alpinisme, en escalade ni en cascade de glace. Pas d'avis de l'appli sur les conditions.
4. **Privé par défaut.** Rien n'est montré aux autres sans un geste clair. Position éteinte au départ, vers un seul groupe, jamais le trajet.
5. **Utile sans compte.** Le compte sert à garder plus, à publier et aux groupes.
6. **Chaque activité a ses besoins.** On adapte plutôt que d'imposer un écran commun.
7. **Des mots simples.** Français, tutoiement, court. Pas de jargon.
8. **Citer les sources**, garder les réponses sur l'appareil, une demande à la fois : ces services sont gratuits et partagés.

## Vitesse, en chiffres

Mesurée par `python3 atelier/tests/vitesse.py`, qui imite un téléphone moyen. Le 25 décembre 2026, version 83 :

| Mesure | Version 83 | Objectif |
| --- | --- | --- |
| Poids de la page, compressée | 427 ko | 450 ko |
| Première ouverture | 0,9 s | 1,5 s |
| Ouvertures suivantes | 0,7 s | 1,2 s |
| Le réseau ne répond plus | aussi long que le réseau | 4 s |

Cartes non comptées : elles dépendent des serveurs des autres. Un objectif manqué se corrige ; il ne se relève qu'avec l'accord de Thibault.

## Ce qui n'est pas décidé

Ne pas trancher à la place de Thibault : nouvelle activité, règle entre utilisateurs, donnée rendue publique, nouveau service payant. Pour le reste, choisir, faire, et dire ce qu'on a choisi.
