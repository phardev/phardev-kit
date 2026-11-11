# ADR-0012 — Secrets : SSM Parameter Store, aucun .env en prod

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Audit : fallback « Test/Test », `load_dotenv(override=True)`, identifiants en clair dans une Lambda.

## Décision

- Secrets dans SSM Parameter Store, gérés via SST, par compte et par environnement.
- Aucun fichier `.env` déployé ; en local seulement, jamais committé.
- Validation Zod de l'environnement **au démarrage** : l'app plante si une variable manque. **Aucune valeur par défaut** pour un secret.
- gitleaks en CI et en pre-commit.

## Conséquences

- Une variable oubliée se voit au déploiement, pas en prod plusieurs semaines plus tard.

## Alternatives rejetées

—

## Références

BE-06, BE-07, Lambda identifiants en clair, F-34.
