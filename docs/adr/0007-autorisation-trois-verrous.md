# ADR-0007 — Autorisation et isolation multi-tenant : trois verrous

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

« Le labo ne voit jamais les ventes » (projet client A), « une pharmacie ne voit que ses missions » (projet client B). Dans le projet audité antérieur, l'isolation reposait uniquement sur le code applicatif, avec un compte superuser derrière.

## Décision

**Verrou 1 — fermé par défaut.** Chaque action est déclarée via `defineAction({ input, permission, handler })` ; la permission est obligatoire (erreur de type sinon). Les permissions rôle × action sont dans un seul fichier. Les routes publiques sont dans une liste blanche explicite.

**Verrou 2 — la base refuse elle-même (RLS).** Rôles Postgres : `migrator` (propriétaire, migrations seules), `app` (sans BYPASSRLS), `lecture` (lecture seule). `SET LOCAL app.org_id` / `app.role` / `app.user_id` (si session) à chaque transaction via `withTenant` (`set_config` paramétré). Policies déclarées dans le schéma Drizzle (`tenantOrgSql`, `sessionUserSql`).

**Verrou 3 — matrice testée et exhaustive.** Test généré : toutes les actions × tous les rôles. La CI échoue si une action n'a pas d'entrée. Tests d'isolation à deux tenants, y compris en accès direct à la base avec le rôle `app`. En intégration, sans navigateur.

Les requêtes transverses (ex. groupement qui voit tout) passent par des policies dédiées au rôle, jamais par un contournement de la RLS.

## Conséquences

- Pour qu'une donnée fuie, il faut que les trois verrous tombent en même temps.
- Mise au point de la perf avec RLS active dès le début.

## Alternatives rejetées

- Contrôles applicatifs seuls : rejeté (BDD-32).

## Références

F-01, BDD-29, BDD-30, BDD-32, A01-2021-01, A01-2021-05.

## Historique

- **2026-11-20** — `withTenant` pose aussi `app.user_id` quand un `userId` UUID est fourni (session vérifiée) ; chemins système / worker sans utilisateur ne le posent pas ; helper `sessionUserSql` pour les policies (issue #77 / kit-proposal 011). F-02 intact (`userId` string, pas de cast `VerifiedSession`).
- **2026-11** — anonymisation 2026-11 (demande explicite de Victor).
