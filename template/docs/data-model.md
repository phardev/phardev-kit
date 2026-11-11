# Data model

Étape obligatoire entre le PRD et les issues (KIT-0005).
Vocabulaire aligné sur `GLOSSARY.md`. Chaque choix structurant → ADR projet dans `docs/adr/`.

## ERD

```mermaid
erDiagram
  %% À compléter
```

## Vocabulaire

| Terme modèle | Terme CONTEXT | Notes |
|---|---|---|
| | | |

## Invariants

-

## Clés métier

| Entité | Clé métier | Unicité / idempotence |
|---|---|---|
| | | |

## Volumes

| Entité / table | Ordre de grandeur | Croissance |
|---|---|---|
| | | |

## Requêtes principales

| Besoin | Tables | Fréquence | Index prévu |
|---|---|---|---|
| | | | |

## Schémas Postgres (KIT-0005)

| Schéma | Rôle | Contenu prévu |
|---|---|---|
| `app` | métier transactionnel | |
| `ref` | référentiels externes | |
| `import` | brut avant validation | |
| `analytics` | étoile (faits + dimensions) | |
| `audit` | journal d'audit (KIT-0008) | |

## Classification des colonnes (KIT-0008)

Toute colonne : `public` \| `interne` \| `confidentiel` \| `personnel` \| `sensible`.
Lister ici les colonnes `personnel` / `sensible` et la justification.

## Isolation (KIT-0007)

| Table | Tenant (`org_id`) | Policies RLS par rôle |
|---|---|---|
| | oui / non | |

## Décisions ouvertes

-
