---
name: data-model
description: "Étape schéma entre PRD et issues (KIT-0005) : produit docs/data-model.md (ERD, invariants, clés, volumes, requêtes, isolation org_id/RLS) avec les 5 schémas Postgres et les conventions du linter. Appelle domain-modeling pour le vocabulaire et les ADR. À utiliser pour « data-model », « modèle de données », « ERD », après PRD avant to-issues. Ne pas pour seulement peaufiner le glossaire (domain-modeling seul), ni pour coder Drizzle/migrations."
---

# data-model

Étape obligatoire entre le PRD et les issues. (KIT-0005)

## Appeler domain-modeling

Appeler le skill Pocock **`domain-modeling`** pour :

- aligner / enrichir `GLOSSARY.md` ;
- enregistrer chaque choix structurant en ADR projet (`docs/adr/`).

Ce skill Phardev porte le **livrable schéma** ; le vocabulaire et les ADR passent par `domain-modeling`.

## Livrable

Compléter `docs/data-model.md` :

- ERD Mermaid
- vocabulaire aligné sur `GLOSSARY.md`
- invariants, clés métier, volumes, requêtes principales
- classification des colonnes (KIT-0008)
- section **Isolation** (ci-dessous)

## 5 schémas Postgres

| Schéma | Contenu |
|---|---|
| `app` | métier transactionnel, normalisé |
| `ref` | référentiels externes, lecture seule pour l'app |
| `import` | données brutes importées, avant validation |
| `analytics` | modèle en étoile (faits + dimensions) |
| `audit` | journal d'audit (KIT-0008) |

Imports : `import` → validation → `app`, clés métier uniques (réimport idempotent).

## Isolation (KIT-0007)

Documenter dans `docs/data-model.md` :

- tables rattachées à un **tenant** (`org_id`) vs tables globales ;
- **policies RLS** prévues par rôle (qui voit quoi, au niveau ligne).

Sans cette section remplie, ne pas découper d'issues données (`to-issues` s'arrête).

## Implémentation Drizzle (projet)

Tables métier → `packages/db/src/schema/` (exporter `index.ts`), **pas** dans `schema.ts` kit.
`drizzle.config` + `lint:schema` + `db:migrate` / db-test les chargent automatiquement (kit-proposal 007).

## Conventions du linter (rappel)

- `*_id` → vraie FK + `ON DELETE` explicite
- NOT NULL par défaut ; nullable justifié
- `timestamptz` ; montants `numeric` ou centimes ; pas de `smallint` pour quantités
- PK UUID v7 ; `created_at` / `updated_at` / `org_id` si données de tenant
- chaque index justifié ; tokens hashés + expiration
- classification obligatoire ; zéro table de test ou de backup

## Grill et suite

Le modèle passe au grill. Une issue qui contredit le modèle → mise à jour du modèle d'abord (accord Victor), puis code. Ensuite → `to-issues`.
