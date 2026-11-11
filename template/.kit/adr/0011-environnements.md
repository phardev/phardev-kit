# ADR-0011 — Environnements : local, CI, staging, prod

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Un Next.js testé sur Vercel ne se comporte pas comme sur Lambda (cache, middleware, images). Une preview Vercel connectée à un RDS imposerait d'ouvrir la base sur internet.

## Décision

| Environnement | Où | Pour quoi |
|---|---|---|
| Local | Mac de Victor | dev quotidien |
| CI | GitHub Actions + Postgres jetable | tests, matrice, e2e sur chaque PR |
| Staging | AWS, même stack que la prod (stage SST) | recette, démos client, pilote |
| Prod | AWS, compte du propriétaire | — |

Vercel n'est utilisé que pour des maquettes **sans données réelles**.

## Conséquences

- Ce qui est testé en staging est ce qui tourne en prod.
- Pas de preview par PR sur AWS en v1 (coût) ; possible plus tard via un stage SST par PR.

## Alternatives rejetées

- Vercel en dev / preview + AWS en prod : rejeté (divergence des environnements, base exposée).

## Références

F-01 (middleware non exécuté).
