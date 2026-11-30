# ADR-0005 — Conception et évolution du schéma de données

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Le schéma du projet audité antérieur a été construit au fil des features. L’audit externe B : « le schéma n'est pas du tout adapté au calcul d'indicateurs ». L’audit externe A : FK manquantes, doublons via ON CONFLICT mal défini, colonnes nullables, SmallInt dépassé, double système d'utilisateurs, 30 index inutiles sur 37, tables de test et de backup en prod, token de reset en clair.

## Décision

**1. Étape `data-model` obligatoire entre le PRD et les issues.** Elle produit `docs/data-model.md` : ERD Mermaid, vocabulaire aligné sur CONTEXT, invariants, clés métier, volumes, requêtes principales. Elle passe au grill ; chaque choix structurant fait l'objet d'un ADR. Une issue qui contredit le modèle → mise à jour du modèle d'abord (accord de Victor), puis code.

**2. Schémas Postgres par usage :**

| Schéma | Contenu |
|---|---|
| `app` | métier transactionnel, normalisé |
| `ref` | référentiels externes (référentiel produits, annuaires), lecture seule pour l'app |
| `import` | données brutes importées, avant validation |
| `analytics` | modèle en étoile (faits + dimensions), alimenté par `apps/worker`, faits partitionnés par mois |
| `audit` | journal d'audit (ADR-0008) |
| `auth` | identité, sessions, secrets auth — propriétaire `auth_svc` (Lot 4c / ADR-0006) |

Imports : `import` → validation Zod → `app`, avec clés métier uniques (réimport idempotent).

**3. Linter de schéma en CI :**
- toute colonne `*_id` a une vraie FK avec `ON DELETE` explicite ;
- NOT NULL par défaut, nullable justifié en commentaire ;
- `timestamptz` pour les dates, montants en `numeric` ou centimes entiers, jamais `smallint` pour des quantités ;
- PK en UUID v7 ;
- `created_at`, `updated_at`, et `org_id` pour toute table contenant des données de tenant ;
- chaque index justifié par la requête qu'il sert ; script de détection des index doublons ou inutilisés sur le seed de perf ;
- tokens (reset, invitation) hashés et avec expiration ;
- classification obligatoire des colonnes (ADR-0008) ;
- zéro table de test ou de backup.

**4. Migrations :** SQL relu en PR, jamais modifié après merge, uniquement vers l'avant ; expand → migrate → contract pour les changements risqués. Les agents appliquent les migrations **uniquement sur des bases jetables** (local, CI). Staging et prod : approbation manuelle de Victor via un environnement protégé GitHub Actions.

## Conséquences

- Une demi-journée à une journée de modélisation au début de chaque projet.
- Le modèle en étoile demande un worker pour alimenter `analytics`.

## Alternatives rejetées

- Schéma construit au fil des issues : rejeté (cause directe des findings du projet audité antérieur).
- Redshift d'emblée : non, uniquement si le modèle en étoile sur Postgres ne suffit pas (mesuré, ADR).

## Références

Rapport d’audit externe (synthèse 3.2.3), BDD-33 à BDD-39, BE-14, doublons `data_inventorysnapshot`.

## Historique

- **2026-11** — anonymisation 2026-11 (demande explicite de Victor).
- **2026-11-30** — anonymisation rc.9 : retrait des noms de produits tiers / cabinets identifiants (demande explicite de Victor).
- **2026-11-12** — Lot 4c : 6ᵉ schéma Postgres `auth`, rôle NOLOGIN `auth_svc`, tables Better Auth via `defineTable` / `defineSchemaTable`. `org_id` FK vers `auth.organization` (exception linter retirée). Isolation : `app` / `lecture` sans USAGE sur `auth` (pas d'accès hash / TOTP / tokens).
- **2026-11-12** — `auth.member` / `auth.invitation` : pas de `updated_at`. Le plugin organization Better Auth 1.7 ne mappe que `createdAt` sur ces modèles (pas de `updatedAt` dans le schéma plugin) ; l'ajouter en colonne orpheline ne serait pas maintenu par BA sans hooks custom — reporté tant que BA ne l'expose pas.
