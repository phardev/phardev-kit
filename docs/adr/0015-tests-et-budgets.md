# ADR-0015 — Stratégie de tests et budgets de temps

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Les suites Playwright atteignaient 45 minutes (création de base, seed, e2e).

## Décision

**Où tourne quoi :**

| Lieu | Contenu |
|---|---|
| **Local (avant push)** | lint + typecheck + tests des **packages touchés** seulement, **≤ 2 workers** |
| **CI** | suite complète, génération de projet, builds Next, e2e |
| **Local exception** | `generate-local` uniquement pour **déboguer un échec CI** lié au template |

Jamais deux agents qui lancent des tests en même temps sur le même checkout.

**Budgets :**

| Boucle | Durée |
|---|---|
| TDD (Vitest watch, tests touchés) | < 5 s |
| Pre-push local (lint + typecheck + tests packages touchés, ≤ 2 workers) | < 1 min |
| CI de PR | cible 3–5 min, **échec au-delà de 10 min** |
| Suite complète | la nuit et avant merge vers `main`, en sharding — **CI uniquement** |

**Moyens :**
- La matrice d'accès est testée en intégration sur les handlers (ADR-0007), pas en e2e.
- Playwright réservé aux parcours critiques (~20–40), session par rôle réutilisée (`storageState`), données créées par API ou en base, jamais via l'UI.
- Base de test : migrate + seed projet (`kit.config.ts` → `dbTest.modelSeed`) **une fois** dans une base modèle, puis `CREATE DATABASE … TEMPLATE` **par fichier de test**. Isolation = clone de base (pas de BEGIN/ROLLBACK : l'audit Lot 4d écrit hors transaction métier). Postgres en RAM, `fsync` et `synchronous_commit` désactivés.
- Playwright : `reuseExistingServer: false`, port e2e dédié (3100), jamais le `next dev` ni la base locale du développeur.
- e2e sur `next build && next start`, jamais sur `next dev`.
- Sur PR : intégration complète + e2e `@smoke` + `--only-changed` (**CI**).
- Outils : Vitest, Playwright, Maestro pour le mobile (ADR-0026).


## Conséquences

- La CI tourne en arrière-plan ; l'agent passe à l'issue suivante.
- Le dépassement de budget est une erreur : la dérive se voit immédiatement.

## Alternatives rejetées

—

## Références

BE-19, BE-21 (0 % de tests, CI sans tests).

## Historique

- **2026-11-18** — Récolte kit : local = lint + typecheck + tests packages touchés (≤ 2 workers) ; suite complète / generate / Next / e2e = CI seulement ; pas deux agents en parallèle sur les tests ; `generate-local` local seulement pour debug CI template. (demande Victor)
- **2026-11-16** — Clarification : isolation par clone TEMPLATE par fichier (pas de transaction annulée — audit 4d hors txn) ; seed `dbTest.modelSeed` ; Playwright port 3100 / `reuseExistingServer: false`.
- **2026-11-12** — Lot 5 : harnais TEMPLATE + Playwright smoke/axe/viewports.
