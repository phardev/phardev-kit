# ADR-0007 — Autorisation et isolation multi-tenant : trois verrous

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

« Le labo ne voit jamais les ventes » (projet client A), « une pharmacie ne voit que ses missions » (projet client B). Dans le projet audité antérieur, l'isolation reposait uniquement sur le code applicatif, avec un compte superuser derrière.

## Décision

**Verrou 1 — fermé par défaut.** Chaque action est déclarée via `defineAction({ input, permission, handler })` ; la permission est obligatoire (erreur de type sinon). Les permissions rôle × action sont dans un seul fichier. Les routes publiques sont dans une liste blanche explicite.

**Verrou 2 — la base refuse elle-même (RLS).** Rôles Postgres : `migrator` (propriétaire, migrations seules), `app` (sans BYPASSRLS), `lecture` (lecture seule). `SET LOCAL app.org_id` / `app.role` via `withTenant` (rôles non réservés) ; rôle applicatif **`admin` réservé** — seul `withAdminRole` peut poser `app.role=admin` (+ `app.org_id` / `app.user_id` depuis les champs session). `app.user_id` sinon via `withTenantFromSession` uniquement (F-02). Policies déclarées dans le schéma Drizzle (`tenantOrgSql`, `sessionUserSql`). Les policies de lecture transverse admin doivent exiger un GUC d’armement projet (ex. `app.admin_read`) **en plus** du rôle — jamais BYPASSRLS.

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

- **2026-11-27** — `withTenant` / `withTenantFromSession` refusent `role === "admin"` ; seul `withAdminRole` pose `app.role=admin` (issue #91 / kit-proposal 017). `withAdminRole` exige une `VerifiedSession` brandée (`role === "admin"` vérifié avant `begin`). `runPrivateAction` route les sessions `admin` via `withAdminRole` et écrit l’audit allowed dans la même transaction que l’action.
- **2026-11-21** — `withTenant` (système / worker) ne pose jamais `app.user_id` ; seul `withTenantFromSession` le pose à partir des champs session (`runPrivateAction`) — pas d’arg `userId` libre (issue #77 / revue PR #78). Helper `sessionUserSql`. F-02 intact.
- **2026-11-20** — introduction `app.user_id` / `sessionUserSql` (issue #77 / kit-proposal 011) ; signature revue ensuite (chemins séparés).
- **2026-11** — anonymisation 2026-11 (demande explicite de Victor).
