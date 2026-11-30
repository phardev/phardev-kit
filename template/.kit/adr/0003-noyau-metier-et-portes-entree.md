# ADR-0003 — Noyau métier indépendant et portes d'entrée

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Le projet client B (mobile + API) a besoin d'une API mobile, d'une IP fixe sortante (API RH tierce sans webhooks), de webhooks et de tâches planifiées ; le projet client A (plateforme commerciale multi-tenant) peut démarrer en Next.js seul. Dans le projet audité antérieur, un contrôle présent sur un chemin et absent sur un autre a ouvert /admin sans authentification (F-01).

## Décision

```
packages/core   règles métier et d'autorisation pures (aucun import Next/Hono/HTTP)
packages/db     schéma Drizzle, migrations, RLS, accès aux données
packages/auth   encapsulation de Better Auth (ADR-0006)
apps/web        Next.js : interfaces + server actions qui appellent core
apps/api        Hono : API mobile, webhooks, intégrations (si besoin)
apps/worker     tâches planifiées, outbox, agrégats (si besoin)
apps/mobile     Expo (si besoin)
```
- Toute entrée (web, mobile, webhook, tâche) passe par `core`.
- Un lint du kit **interdit d'importer `packages/db` depuis `apps/*`**.
- Les apps optionnelles sont ajoutées seulement quand le besoin existe, sans déplacer le reste.

## Conséquences

- Une règle métier n'existe qu'à un endroit ; les auditeurs lisent toutes les règles dans un dossier.
- La majorité du TDD porte sur `core`, testable en millisecondes.
- Demande un peu de discipline, imposée par le lint.

## Alternatives rejetées

- Tout dans Next.js (route handlers + server actions) : rejeté, ne couvre ni le mobile ni l'IP fixe, et disperse les règles.

## Références

F-01, A01-2021-01 (audit externe B).

## Historique

- **2026-11** — anonymisation 2026-11 (demande explicite de Victor).
- **2026-11-26** — `limits.actionTimeoutMs` + `TimeoutError` natifs sur `defineAction` / `definePublicAction` (#94 / kit-proposal 020) ; filet SQL = `transaction_timeout` PG17+ (#96), pas le `Promise.race` (demande explicite de Victor).
- **2026-11-30** — anonymisation rc.9 : retrait des noms de produits tiers identifiants (demande explicite de Victor).
