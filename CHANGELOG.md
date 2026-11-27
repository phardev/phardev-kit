# Changelog

Toutes les versions notables de **phardev-kit** sont documentées ici.

Le format s'inspire de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/),
et ce projet adhère au [Semantic Versioning](https://semver.org/lang/fr/).

Les versions du kit sont publiées comme **tags git sur `main`** (`v0.1.0`, …).

## [Unreleased]

### Added

- **`withAdminRole`** (#91 / kit-proposal 017) : seul chemin kit qui pose `app.role=admin`. Prend une **`VerifiedSession` brandée** (même type F-02, pas d’ids en clair) et refuse tout rôle ≠ `admin` avant `begin` ; `orgId` / `userId` lus depuis cette session. `withTenant` / `withTenantFromSession` **refusent** `role === "admin"` avant toute requête. `runPrivateAction` route les sessions `admin` via `withAdminRole` et écrit l’audit **allowed** **dans la même transaction** que l’action (échec action → pas d’audit ; échec audit → pas d’action).
- **`audit.meta.targetOrgIds`** (#92 / kit-proposal 018) : clé allowlist optionnelle `uuid[]` bornée (max 64, **sans doublons**) pour journaliser les orgs cibles d’une lecture admin cross-org — ids internes seulement, pas de PII.
- **`kitConfig.e2e.enabled`** (#83 / kit-proposal 005) : défaut **`false`** (pas de navigateur en local) ; `true` → scripts `test:e2e*` / smoke CI. Job `e2e-smoke` toujours présent (check requis, exit 0 explicite si false). Kit `ci:local` : lance `test:ui` (unit) si UI touchée ; **ne lance jamais** `test:ui:browser` (Playwright), même si `enabled=true`.
- **`rgpdPersonalColumnsFromTables`** (#84) : liste `personnel` + `sensible` pour export RGPD et suppression de compte (ADR-0008) — `auth.session.ip_address` / `user_agent` inclus.
- **Timeout natif `defineAction`** (#94 / kit-proposal 020) : `limits.actionTimeoutMs` (défaut 30s) + `TimeoutError` (504) sur `defineAction` / `definePublicAction` ; `kitConfig.timeouts` ; middleware Hono `createRequestTimeoutMiddleware` ; formulaire login navigateur (`AbortSignal.timeout` + catch/finally, message « Service momentanément indisponible ») ; **n’annule pas le SQL** — filet = GUCs Postgres.
- **`transaction_timeout` PG17+** (#96 / kit-proposal 022) : migration forward-only `0011_kit_transaction_timeout` (`app`/`auth_svc` 28s, `worker` 298s) + miroir sur login disposable `kit_*` au bootstrap ; préflight `server_version_num` avec message kit explicite si &lt; 17 ; **Postgres 17+ obligatoire** — ADR-0004.
- **`needsTwoFactorScreen` façade** (#90 / kit-proposal 016) : `createAuth().needsTwoFactorScreen(headers)` — même chemin rôle + flags 2FA serveur que `getVerifiedSession` (helper partagé) ; `true` si rôle gated et 2FA non satisfaite ; pas d’export public (pas d’`authDb` aux apps). **Call site template** : `/login` et `/login/two-factor` décident côté serveur (form / 2FA / `/demo`) — le proxy **ne** redirige **plus** ces pages sur cookie seul (F-01).
- **`auth.totpIssuer`** (#89 / kit-proposal 015) : configurable via `kit.config` / `AuthKitConfig` (défaut `"phardev"`) ; branché sur `twoFactor({ issuer })` ; validé non-vide au boot.
- **`bootAppRoles` / boot web** (#98 / kit-proposal 024) : le gabarit `apps/web` appelle `bootWebAppRoles(kitConfig.appRoles)` depuis `instrumentation` (Node, pas Edge) via `@repo/core` — plus de `AppRolesConfigError` post-login faute de bootstrap. Test de démarrage réel via `register()` sans `configureAppRoles` / `bootWebAppRoles` dans le test. Contrat documenté dans AGENTS-core. Un second appel (local + kit) n’élève pas : écrasement idempotent.
- **`ci:local` apps unit** (#95 / kit-proposal 021) : en plus des `packages/<name>/`, Vitest unit reçoit les `apps/<name>/src` touchés (`*.unit.test.ts`, workers ≤ 2).

### Changed

- **`auth.session.ip_address` / `user_agent` → `personnel`** (#84 / kit-proposal 006) : reclassification template (redaction logs + export RGPD) — plus `interne`.
- **`login_lockout` fingerprint + purge + incrément atomique** (#97 / kit-proposal 023) : migration forward-only `0010_kit_login_lockout_fingerprint` (clé HMAC `subject_fingerprint`, plus d’e-mail en clair) ; UPSERT SQL atomique ; `purgeStaleLoginLockouts` exporté (TTL / rétention = `lockoutDurationSeconds`, documenté ADR-0006) ; tags kit `NNNN_kit_*` reconnus par `db:migrate`.
- **`tokens.css` → zone projet** (#88 / kit-proposal 014) : `generate:tokens` écrit `packages/ui/src/project/generated-tokens.css` (hors `kit.lock`) ; `styles.css` / export `@repo/ui/tokens.css` pointent ici ; Copier `_skip_if_exists` pour `tokens.css` et `generated-tokens.css` (pas d’écrasement à l’update).
- **Bootstrap rôles idempotent** (#86 / kit-proposal 012) : nouvelle migration forward-only `0009_kit_roles_idempotent` (`DO $$ … IF NOT EXISTS`) — **sans** modifier `0000` / `0001` / `0007` déjà livrés (ADR-0005).
- **`apps/web/next-env.d.ts`** : gitignoré (artefact Next réécrit au démarrage) — retiré du suivi template.

### Fixed

- **`db:migrate` forward kit** : le garde-fou baseline ne bloque plus les nouvelles migrations `NNNN_kit_*` lorsque des hash kit sont déjà présents (refus seulement si schéma kit sans aucun hash).
- **`check-reference`** (#93 / kit-proposal 019) : ignore `.next`, `.next-web`, `dist`, `.turbo`, `node_modules`, `.git` (plus de faux positif Turbopack après build local).

#### Migration projets existants (017 — withAdminRole / refus admin)

Le schéma du **projet pilote** (`withAdminRead` → `withTenant(..., "admin")` puis `set_config('app.user_id')` / `app.admin_read`) **casse** si l’on refuse `admin` dans `withTenant` sans helper de remplacement. Après update kit :

1. **Fichier** `packages/core/src/project/with-admin-read.ts` : remplacer  
   `withTenant(sql, session.orgId, "admin", async (tx) => { … })`  
   par  
   `withAdminRole(sql, session, async (tx) => { … })`  
   où `session` est la **`VerifiedSession`** déjà vérifiée (import `withAdminRole` depuis `@repo/db`). **Ne pas** passer `{ orgId, userId }` en clair — le helper exige la session brandée et vérifie `role === "admin"`.
2. **Dans le même callback** : retirer le `set_config('app.user_id', …)` redondant (`withAdminRole` le pose déjà depuis la session). Garder `app.admin_read` / `app.admin_read_resources` + `audit_log` dans la même tx.
3. **Garde CI projet** (`admin-read-guard-scan.ts`) : retirer `withTenant(..., "admin")` de l’allowlist utile ; **ajouter** le fichier kit qui implémente `withAdminRole` (ex. `packages/db/src/client.ts`) à `ALLOWED_TS` pour que le scan `set_config('app.role','admin')` ne échoue pas.
4. **Actions `defineAction` admin** : aucun changement projet si vous utilisez le `runPrivateAction` kit — il appelle déjà `withAdminRole(session)` et pose l’audit allowed dans le même `begin` que l’action.

#### Migration projets existants (lot E — audit meta / IP personnel / e2e)

1. **`targetOrgIds`** : brancher les lectures admin cross-org via `createAuditWriter` / `parseAuditMeta({ targetOrgIds })` — retirer les `INSERT` directs hors allowlist. Les doublons d’UUID sont **refusés**.
2. **IP / UA** : aucune migration SQL ; après update, `ip_address` / `user_agent` sont `personnel` → **redaction pino** et **inclusion export RGPD + suppression de compte** (`rgpdPersonalColumnsFromTables`). Si le projet avait forcé `personnel` localement, retirer le doublon.
3. **`kit.config`** : ajouter `e2e: { enabled: false }` (défaut kit) ; passer à `true` seulement si vous voulez Playwright en CI / `test:e2e*`. Le job `e2e-smoke` reste (check requis). Le `ci:local` **kit** ne lance jamais de navigateur (`test:ui:browser` exclu) — seuls les tests UI unitaires tournent si `packages/ui` est touché.

#### Migration projets existants (boot appRoles / #98)

1. **Si votre projet a déjà ajouté `configureAppRoles` / un helper équivalent au boot web** : retirez cet appel local après la mise à jour pour éviter un double appel. Le template le fait désormais dans `instrumentation`. Un double appel ne plante pas (écrasement), mais un seul chemin de boot reste plus clair.
2. **Rendu Copier / `copier update` sur un `instrumentation.ts` déjà patché** : vérifié lors de la mise à jour réelle du projet sur rc.8 (pas dans `ci:local` kit avec generate sauté).

#### Migration projets existants (lot D — timeouts / PG17)

1. **Postgres 17+** requis (image disposable déjà `17.7`). Préflight `server_version_num` : message kit « PostgreSQL 17 ou plus est requis (version détectée : X) » ; un cluster &lt; 17 échoue aussi sur `ALTER ROLE … transaction_timeout`.
2. **`db:migrate`** applique **`0011_kit_transaction_timeout`**. Les migrations projet suivantes commencent **après** `0011` (ex. `0012_…`). Si le projet a déjà posé des `transaction_timeout` locaux, aligner ou retirer le doublon.
3. **`kit.config`** : ajouter le bloc `timeouts` (`actionMs` / `apiRouteMs` / `transaction`) — baisser un seuil = affaiblir un garde-fou.
4. **Enveloppes projet** `wrapActionTimeout` / `TimeoutError` locales : retirer après update — le moteur kit couvre `.run`.
5. **Login roles infra** (`kit_*` hors disposable) : `ALTER ROLE … SET transaction_timeout` comme le bootstrap db-test (carriers seuls ne suffisent pas à la connexion).

#### Migration projets existants (lot C — lockout / totpIssuer / needsTwoFactorScreen)

1. **`db:migrate`** applique **`0010_kit_login_lockout_fingerprint`** (recréée `auth.login_lockout` sans e-mail — lignes éphemères perdues, OK). Les migrations projet restantes doivent commencer **après** `0010` (ex. `0011_…`) — puis `0011_kit_transaction_timeout` (lot D) pousse le plancher à `0012_…`.
2. **`kit.config` auth** : ajouter `totpIssuer: "<nom produit>"` sous `auth` ; brancher `createAppAuth({ kit: kitConfig.auth })` si ce n’est pas déjà le cas (web + api).
3. **Soft-auth 2FA** : `/login` et `/login/two-factor` routent via `needsTwoFactorScreen` + `getVerifiedSession` (serveur). Retirer tout bounce proxy « cookie → /demo » sur ces pages.
4. **Purge** (optionnel) : planifier `purgeStaleLoginLockouts` (worker / cron) — TTL / rétention = `lockoutDurationSeconds` (ADR-0006).

#### Migration projets existants (lot B — CI / tokens / bootstrap)

1. **`next-env.d.ts`** : ajouter `apps/web/next-env.d.ts` au `.gitignore` projet, puis :
   `git rm --cached apps/web/next-env.d.ts`
   Next le régénère au prochain `next dev` / `build`.
2. **Tokens (#88)** : après update, lancer `pnpm --filter @repo/ui generate:tokens` ; committer `packages/ui/src/project/generated-tokens.css` ; Copier ne réécrase pas `tokens.css` / `generated-tokens.css` (`_skip_if_exists`). Retirer les contournements `*-vars.css` qui dupliquaient le thème.
3. **Bootstrap (#86)** : à la mise à jour, `db:migrate` applique **`0009_kit_roles_idempotent`** (hash nouveau). Les rôles déjà présents → no-op. Les fichiers `0000` / `0001` / `0007` **ne changent pas** (pas de re-baseline de leurs hash). Journal : `syncJournalFromSqlFiles` ajoute le tag `0009_kit_roles_idempotent` sans toucher aux `0009_+` / `0010_+` projet.
4. **`distDir` custom** (contournement 019) : une fois sur rc.8, revenir au `distDir` Next par défaut si le projet l’avait déplacé hors `apps/`.

## [1.0.0-rc.7] — 2026-11-21

### Added

- **`kitConfig.ui.activeTheme` (#76 / kit-proposal 010 / #81)** : `pnpm generate:tokens` lit l’id et résout `packages/ui/src/project/<id>-theme.ts` → `project/themes/<id>.ts` → `tokens/themes/<id>.ts` ; branding jour 1 sans modifier les tokens kit.lock ; ui-lab multi-thème inchangé. Id déclaré mais fichier absent → **erreur explicite** à `generate:tokens` et au démarrage web (`instrumentation`) — pas de repli silencieux sur `default`.
- **`app.user_id` via `withTenantFromSession`** (#77 / kit-proposal 011 / #78) : seul chemin qui pose le GUC (champs session) ; `withTenant` (worker / système) ne le pose jamais ; `runPrivateAction` utilise `withTenantFromSession` ; helper `sessionUserSql` ; F-02 intact (pas de cast `VerifiedSession`, pas d’arg `userId` libre).
- **Schéma projet auto branché (#79 / kit-proposal 007 / #80)** : `drizzle.config` charge `src/schema.ts` + `src/schema/index.ts` ; `lint:schema` via `listRegisteredTables()` (kit + projet) ; journal Drizzle `migrations/meta/_journal.json` (0000–0008) ; `pnpm db:migrate` + db-test appliquent **tous** les `*.sql` triés via le journal (hash, plus de liste figée). Dette lint kit `audit_log` actor_* en warn jusqu’à #008.

### Changed

#### Migration projets existants (ex. projet pilote)

1. **Journal** : ne pas écraser `packages/db/migrations/meta/_journal.json` au copier update s’il contient déjà `0009_+`. Après update, lancer une fois `pnpm db:migrate` (ou `db:test:up`) — `syncJournalFromSqlFiles` **ajoute** les tags kit `0000`–`0008` manquants sans supprimer les entrées projet.
2. **DB déjà migrée à la main** : les hash déjà présents dans `drizzle.__drizzle_migrations` sont sautés. Si le schéma kit est déjà présent (`auth.organization`) mais sans hash kit → `db:migrate` **refuse** (aucune migration appliquée) et renvoie la procédure : baseline les hash `0000`–`0008` (INSERT sans rejouer) ou recrée le disposable (`db:test:down` / `up`).
3. **Retirer les contournements** : `seed-ensure-migrations.mjs`, `lint-schema-project.mjs`, et le `drizzle.config` limité à `schema/index.ts` — revenir au template (dual schema + `lint:schema` kit).
4. **Generate** : tant qu’il n’y a pas de snapshot baseline kit, `drizzle-kit generate` avec dual schema peut tenter de recréer le DDL kit — conserver un generate ciblé `schema/index.ts` si besoin, ou régénérer une baseline après alignement journal.
5. **Thème / CSS (010)** : sortir la surcharge CSS ad hoc (overrides `--token-*` / `tokens.css` forcé / fork de `tokens/themes/`) vers `packages/ui/src/project/<id>-theme.ts` (export `<id>Theme` ou `theme`), poser `ui: { activeTheme: "<id>" }` dans `kit.config.ts`, lancer `pnpm --filter @repo/ui generate:tokens`, supprimer la surcharge. Un id dans `kit.config` sans fichier aux trois emplacements **échoue** (generate + démarrage) — ne jamais compter sur un repli `default`.

### Fixed

- **`pnpm ci:local` (kit)** : `db:test:up` / `down` autour des tests de zones qui touchent la base (plus d’`ECONNREFUSED` entre `test:core` et `test:db`) ; `test:ui` déclenche aussi `db:test:up` ; ui-lab sérialisé hors suite complète.
- **Semgrep local** : install dans un venv (`SEMGREP_VENV`) — compatible PEP 668 / Homebrew Python pour `ci:local`.
- **Risque kit** : chemins `template/**` évalués comme dans un projet (`template/packages/db/**` → 🔴, `revue-ok`).
- **`db:migrate`** : garde-fou baseline kit (schéma présent sans hash → refus explicite).
- **knip** : `ignoreUnresolved` pour `.next/dev/types/` (Next 16).

## [1.0.0-rc.6] — 2026-11-20

### Added

- **`resolveSessionRole`** (#71 / issue #70) : hook optionnel après membership / avant mint ; `sessionRoleSource` + `sessionRoleSourceGrantSql` (GRANT colonne `auth_svc` + policy liée à `app.role_lookup_org`) ; lecture sous `auth_svc` via identifiants postgres.js (pas d'`unsafe`) ; fail-closed `SESSION_ROLE_UNRESOLVED` (throw / undefined / null / `""` / rôle invalide → pas de session, journal + `audit_log` denied).
- **`pnpm ci:local`** (#73) : gate PR locale (template + kit) sans GitHub Actions payant — miroir des contrôles utiles de `ci.yml`, rapport Markdown (SHA, OK/KO, `SAUTÉ — raison`, risque, durée) à coller dans la PR ; verrou un agent ; refuse un working tree dirty ; un contrôle KO → exit ≠ 0 ; AGENTS-core / start-issue / modèle de PR / ADR-0015 & 0017.

### Fixed

- **Semgrep `generate`** (#72) : retire `--no-suppress-errors` de `semgrep scan` (flag réservé à `semgrep ci` → `unknown option` sous 1.186.0) ; conserve `--error` / `--metrics=off` / JSON + plantage si résultats absents ; corrections associées (shell env, AES `authTagLength`, pnpm supply-chain, OSV ignores CI-only).

## [1.0.0-rc.5] — 2026-11-20

### Changed

- **Go Victor + guide de test manuel** : avant toute issue, explication simple (quoi / comment / pourquoi / impact utilisateur ou sécurité), questions, plan, stop pour go ; en fin de PR, guide de test manuel (comptes, pages, attendu, refus — ou ce que la CI prouve si rien n'est visible). AGENTS-core, `start-issue`, modèle de PR, ADR-0027.
- **Semgrep CLI** : remplace `semgrep-action` (obsolète) par `pip install --require-hashes` (`semgrep==1.186.0`, fichier `.kit/ci/semgrep-requirements.txt`) ; règles `p/owasp-top-ten` depuis le registre (jamais vendues dans le kit) ; plantage (exit hors 0/1 ou fichier résultats absent) → étape rouge ; `kit-self-test` / `generate` exécute réellement le scan.

### Fixed

- **Semgrep faux vert** : un crash moteur (ex. sévérité MEDIUM rejetée par une vieille CLI) ne peut plus être marqué `success` — outcome + agrégat security.

## [1.0.0-rc.4] — 2026-11-20

### Fixed

- **gitleaks** : binaire épinglé + SHA256 (plus de `gitleaks-action`, licence org) ; agrégat `steps.*.outcome` inchangé
- **Budgets template** : découpe `fake-data.ts` / ui-lab sous `maxFileLines` ; job `generate` vérifie les budgets full-repo hors `kit.lock` ; lock ADR-0020 étendu (`auth` / `config` / `ui` / `integrations` / `db` hors `schema/`) ; expositions `.claude|cursor/skills/` hors budgets (miroirs `.kit/skills/`)
- **kit.lock couverture** : `check-kit-lock` (projets générés) échoue si un fichier sous chemin kit n’est pas dans le lock ; zones projet documentées (`docs/kit-lock-zones.md`, AGENTS-core) : `schema/`, `core` hors `engine/`, `integrations/src/adapters/`, `ui/src/project/` — corrige l’oubli rc.3 (209 fichiers)

## [1.0.0-rc.3] — 2026-11-19

### Fixed

- **CI projet généré** : budgets n’exemptent plus que `.kit/` + chemins `kit.lock` (schéma / auth / intégrations restent soumis) ; `knip.json` `ignoreIssues` généré depuis `kit.lock` (plus de globs `packages/**`) ; job `security` agrège `steps.*.outcome` et échoue si gitleaks / osv / semgrep / shell a échoué ; osv via binaire + SHA256 ; guardrails / budgets via fichier (anti-ARG_MAX) ; job `generate` rejoue les commandes `ci.yml`
- **OSV projet généré** : `turbo` 2.9.14, `vitest` 4.1.12, `hono` 4.13.19, overrides `esbuild` / `fast-xml-parser` / `minimatch` pour un lockfile sans findings connus

## [1.0.0-rc.2] — 2026-11-19

### Added

- **Rotation des clés (#50 / #60, Closes #26)** : `previousKeys` dual-key (`AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS` / `KEY_ID`), AES-GCM unique (`aes-gcm.ts`), erreur `CRYPTO_KEY_UNKNOWN`, job `crypto.reencrypt_batch` (lots idempotents, reprise par état `keyId ≠ courant`, audit `sourceKeyCounts` + clé cible), chargeur unique env→provider (`encryption-keys-env` + Zod contenu), runbook `rotation-cles.md`, PA-SEC-13
- **Retours premier projet — kit-proposals (#56 / #57 / #58)** : `.gitignore` `input/` ; promotion risque contenu **code-only** ; retrait du job visual projet + `revue-ok` sur chemins UI (ADR-0019)

### Changed

- **Plan GitHub gratuit (#51)** : bootstrap soft (pas d’échec si rulesets/automerge indisponibles), automerge via API merge (plus de `--auto`), garde `release.yml` sur `actor` + `triggering_actor` ; revue : `--match-head-commit`, checks requis = app Actions + workflow `ci.yml` uniquement
- **Budgets CI (#49, #18)** : découpe `lint-schema` / `db-test` sous les plafonds kit

### Fixed

- **Shellcheck (#46, #42)** : warnings bloquants + shebang sur les entrypoints
- **Pagination CI (#47 / #48, #43)** : plafond `max` accepté hors `paginationSchema` ; littéral `max` ≤ `maxPageSize` kit

## [1.0.0-rc.1] — 2026-11-18

### Added

- **Lot 7 (KIT-0017 / KIT-0019, Closes #10 #34)** : CI de référence des projets générés — `ci.yml` (lint/schema, typecheck, knip, unit, intégration, e2e smoke, visual, gitleaks/osv/semgrep, shellcheck+anti-eval, kit-guards, budgets, pagination, guardrails) ; `governance.yml` (risk / revue-ok / automerge, `pull_request_target` anti-falsification) ; `nightly.yml` / `release.yml` (ZAP, Prowler, deploy désactivés Lot 8) ; `renovate.json` ; bootstrap GitHub (rulesets, labels, env prod, défaut `dev`) ; lint racine kit ; ADR-0017/0019 Historique (option B)
- **Lot 9 Partie A (`apps/web`)** : Next.js **16.4.6** App Router, Better Auth via `packages/auth` (`createAppAuth`, allowlist `/api/auth/*`), `createProjectCore` + page démo, CSP nonce + en-têtes (F-01 / F-06), `proxy.ts` confort seulement
- **Lot 9 Partie B (`packages/ui`)** : tokens sémantiques TypeScript → CSS/Tailwind, thèmes `default` + `example`, composants shadcn de base (button, input, label, card, dropdown-menu, popover), pattern **one-button** (4 états), lint anti-valeurs en dur, page `/ui-lab` (dev only) ; stub NativeWind v1.1
- **ADR-0029** : écart CSP `style-src-attr 'unsafe-inline'` pour overlays Radix (scripts restent stricts)
- **Lot 10 (KIT-0028)** : skills vendor figés sous `template/.kit/skills/vendor/` (Vercel, Supabase, Expo, AWS, Currents, Trail of Bits) ; `skill-creator` Anthropic en kit-only (`skills/kit/`) ; catalogue SHA / relecture / exclusions
- **Lot 6 (KIT-0022, Closes #21)** : `@repo/integrations` — outbox transactionnelle, webhooks (signature / horodatage / idempotence / whitelist), worker (retries, dead, timeouts, purge), rôles `worker`/`ingest` ; modèle `_template` ; adaptateurs SES (`EmailSender`) et HIBP k-anonymity (`LeakedPasswordChecker`, timeout fail-open) branchés sur `createAppAuth` ; check CI des fiches `docs/integrations/<service>.md` ; skill Phardev `integration` ; apps `api` / `worker`
- **Lot 5 (KIT-0015 / KIT-0016, Closes #14 #15)** : harnais DB `CREATE DATABASE … TEMPLATE` par fichier, Vitest unit/intégration, concurrence kit configurable, lint schéma money/index/hashedToken, outils perf (seed volume, EXPLAIN, N+1, p95 nuit, k6), Playwright e2e (`storageState` via API auth, `@smoke`, `--only-changed`, sharding `PW_SHARD`, axe WCAG AA, captures 375/768/1440, `webServer` next build+start)
- **AUTH_COOKIE_SECURE=0** : cookies non Secure pour e2e HTTP localhost uniquement (défaut Secure)
- Revue PR #32 : Playwright `reuseExistingServer: false` + port 3100 ; `db:test:down` auto en fin de `pnpm test` ; mdp e2e aléatoire ; seed modèle `dbTest.modelSeed` ; timeout generate 10 min
- **Récolte kit** : tests locaux = lint + typecheck + packages touchés (≤ 2 workers) ; suite / generate / Next / e2e = CI (AGENTS-core, start-issue, ADR-0015) ; revue une seule passe + issues différées (ADR-0019, pr-review, Closes #17) ; modèle fixe coding / autre famille pour revue (ADR-0018) ; pr-review distingue repo kit vs projet généré (Closes #23)
- **`pnpm ui:preview`** : génère un projet d’essai temporaire, `.env.local` jetable, DB de test + `next dev` pour ouvrir `/ui-lab` en local
- **Garde-fous ESLint** : `no-restricted-syntax` fusionné par zone (F-02 + `sql.unsafe`/`sql.raw` + tokens) ; matrice de fixtures anti-écrasement flat-config
- **UI lab / tokens** : `@theme` mappe vers `--token-*` (plus de self-ref) ; CSP `unsafe-eval` seulement en `next dev` (ADR-0029) ; test Playwright `getComputedStyle` vs tokens (default + example)
- **Design direction v1** : `docs/design/direction-v1.md` + captures Comptoir ; skills vendor `frontend-design` (Anthropic) + `web-design-guidelines` (Vercel) figés KIT-0028
- **Lot 9 UI — étape 2** : tokens **Phardev oklch** (vocabulaire monorepo `background` / `foreground` / `primary*` / `*Muted` / `ring` / `overlay`, rayons 6/8/12/16, échelle 4px, durées de motion), thème `example` = override `primary*` uniquement, **Geist** via `next/font` (`geist`), jeu complet de composants `@repo/ui` (button, input, textarea, checkbox, switch, radio-group, select, combobox, dropdown-menu, popover, dialog, tabs, tooltip, table, toast, badge, avatar, card, skeleton, spinner, progress-bar, status-banner, password-input, filter-chip, separator, form-field-error), **DatePicker + DateRangePicker** (ISO `YYYY-MM-DD`, jours FR), `EmptyState` (pattern one-button, `OneButton` en enveloppe), animations **CSS uniquement** (pas de framer-motion), menu déroulant à largeur de contenu, contraste des badges / bannières, `/ui-lab` étendu à tous les composants ; tests `/ui-lab` via **axe Lot 5** (`@axe-core/playwright` WCAG AA) + clavier (Combobox, DropdownMenu, Dialog, DatePicker)

- **Lot 9 UI — étape 3** : `AppShell` dans `@repo/ui` (rail d'icônes en bureau, en-tête + barre du bas + feuille « Plus » en mobile, `layout` auto/desktop/mobile, `positionMode` viewport/container, `onNavigate`, `AppShellSkeleton`, CSS uniquement) ; **écrans de référence** `/ui-lab` (onglet « Écrans de référence » : coquille, liste paginée, formulaire zod, import CSV fictif, pilotage) en 4 états (vide / chargement / prêt / erreur), données fictives, tokens uniquement ; tests axe WCAG AA (chaque écran × état), clavier formulaire/import, largeurs 375/768/1440
- **Lot 9 UI — étape 3 (polish)** : **rail replié** corrigé (`AppShell` : `brandMark` + `brandLabel`, libellés/pied de rail rognés via `RAIL_LABEL_CLASS`, icônes centrées, info-bulles `Tooltip` sur chaque icône, `data-testid` `app-shell-brand-mark` / `app-shell-brand-label`) ; **motion CSS uniquement** (`css/motion.css` : `ui-fade-slide-in`, `ui-stagger-children`, `ui-crossfade`, View Transitions entre écrans du lab, scale+fade sur dialog / menu / popover, toast qui glisse du bas, ombre au survol des `Card`, kill-switch `prefers-reduced-motion` étendu à `animation: none` + View Transitions) ; **un clic** : action principale au même endroit sur chaque écran (en-tête bureau / barre collante mobile, `ScreenFrame.primaryAction`), actions de ligne au survol + ligne cliquable au clavier, import glisser-déposer sur toute la zone, toasts optimistes, **palette de commandes ⌘K / Ctrl+K** (`CommandPalette` dans `@repo/ui`) ; tests : palette (clavier + retour du focus), `prefers-reduced-motion`, rail replié 375/768/1440, action principale unique, lignes de liste, glisser-déposer
- **Lot 9 UI — étape 4** : baselines Playwright `toHaveScreenshot` pour `/ui-lab` (composants + chaque écran × état × 375/768/1440, animations off, polices prêtes) ; **génération Linux** via workflow manuel `ui-visual-baselines` (image `mcr.microsoft.com/playwright:v1.56.1-jammy` figée, commit + artefact) ; comparaison seule dans la CI de PR (`pnpm test:ui:visual`, jamais `--update-snapshots`) ; doc `docs/design/visual-baselines.md` ; Historique ADR-0021 (v1.1 + validation visuelle Victor) ; skill `pr-review` signale les PR UI/baseline
- **Lot 9 UI — v1.1 « tactile et aéré »** (validée visuellement par Victor) : restyle `@repo/ui` en conservant la palette Phardev (`primary*` / `brandAccent` inchangés) — page gris froid, surfaces blanches, rayons 10/14/16/20/**24**/full, ombres douces `--token-shadow-sm|md|lg` (presque plus de bordures dures), utilitaire `.ui-page-grid`, ease-out `cubic-bezier(0.23, 1, 0.32, 1)` + press `scale(0.97)` (CSS uniquement) ; `Button` pilule + `loading`, `Card` 24 px, `Input` (`leadingIcon` / `trailingIcon`, recherche en pilule), `Table` `density` **comfortable par défaut** / `compact` en opt-in (contexte), `Switch` pilule ; nouveaux `SegmentedControl`, `Stepper`, `Slider` (`@radix-ui/react-slider`) ; Dialog / Popover / Dropdown / Select / Toast / Tabs / FilterChip adoucis ; `/ui-lab` aéré (tableaux confortable + compact côte à côte, démos des nouveaux composants, barre d'outils en `SegmentedControl`) ; skills vendor `emilkowalski/emil-design-eng` + `jakubkrehel/make-interfaces-feel-better` ; docs `direction-v1.md` §8 (remplace la densité Comptoir) ; tests clavier + axe (SegmentedControl, Stepper, Slider, Button loading, densité de table)

### Changed

- **PRD** : Lot 11 remplacé — validation v1.0 sur le premier projet réel (pas de projet test) ; critère §3.3 (déploiement AWS) → Lot 8 ; **v1.0.0** après pré-audit sans finding critique ni élevé

## [0.3.0] — 2026-11-12

### Added

- **Lot 3 (pré-audit)** : `.kit/pre-audit/grille.yaml` (findings audits A/B + OWASP A01–A10), skills Phardev `pre-audit` et `prod-ready`, scripts AWS lecture seule `.kit/scripts/prod-ready/`
- Anonymisation docs (clients / cabinets d’audit) ; préfixe findings `AXO-*` → `B-*`
- **Lot 4a (`packages/db`)** : Drizzle + postgres.js, bootstrap SQL (rôles NOLOGIN `migrator` / `app` / `lecture`, 5 schémas, `ALTER DEFAULT PRIVILEGES`), helpers colonnes / classification / `nullable` / RLS / `withTenant` (set_config lié + validation UUID zod + `appRoles` via `kit.config.ts`), linter de schéma (`defineTable` obligatoire, FK, types, classification, RLS FORCE, `pk-uuid-v7`), Postgres jetable Docker (`db:test:up` / `:down`, port 54329) ; vérif FORCE RLS via catalogue Postgres ; `lint:schema` branché dans `turbo` lint
- **Lot 4b (`packages/core`)** : `createCore` typé (`defineAction` / `definePublicAction`, `VerifiedSession` brandée, `runMatrix` + glob `project/actions/**`), erreurs `ValidationError` / `ForbiddenError` / `NotFoundError`, whitelist publique vérifiée au premier `run()` (mémorisée), `paginationSchema` + limite taille input (KIT-0016), lint interdiction `@repo/db` depuis `apps/*` et casts `VerifiedSession` hors mint
- `@types/node` dans `@repo/config` (types Node pour le monorepo généré ; justifié par `node:fs` / matrix-load)
- **Lot 4c (`packages/auth`)** : Better Auth **1.7.21** encapsulé (`createAuth` / `getVerifiedSession`), schéma Postgres `auth` + rôle `auth_svc`, organisation = cible FK `org_id`, 2FA (F-02) + codes de secours chiffrés, rate limit DB, lockout login kit (`login_lockout`), anti-énumération, `LeakedPasswordChecker` / `AuthEventSink` / `EmailSender`, runbook rotation `BETTER_AUTH_SECRET`
- **Lot 4d (protection des données, KIT-0008 partiel)** : `KeyProvider` (Local + AwsKms fake), chiffrement enveloppe colonnes `sensible` (AAD, cache DEK, rotation), codes de secours via KeyProvider, `audit.audit_log` ajout seul + écritures auto (`defineAction`, auth, lectures sensibles), logger pino + redaction classification, linter tenant par FK organisations (Closes #24) ; KMS réel / Object Lock / restore → Lot 8
- Skill Phardev `pr-review` : revue indépendante de PR (remplace Bugbot, ADR-0018)
- Dogfooding skills du kit : `scripts/expose-kit-skills.mjs` + check CI (`check:kit-skills`)
- `scripts/generate-local.mjs` : outil pour rejouer le job CI `generate` en local (deux combinaisons Copier)

### Changed

- ADR-0018 / 0019 : Bugbot remplacé par le skill `pr-review` (nouveau chat, autre famille de modèles ; pas de coût supplémentaire)
- CI kit : mot de passe DB de test généré (`openssl rand`), image Postgres figée (17.7 + digest), plus de service GHA hardcodé
- `kit.lock` verrouille aussi `packages/core/src/engine/**` (socle core, ADR-0020) ; `project/**` reste libre

### Fixed

- Corrections de revue Lots 3–4 : FORCE RLS catalogue, `DATABASE_URL` obligatoire au démarrage (pas de défaut vide), aliases uniques tests DB, 2FA au niveau session / trust device off, durcissement audit / crypto sensible / `AuthEventSink`

## [0.2.0] — 2026-11-11

### Added

- **Lot 1 (récolte)** : inventaire skills/process (`docs/harvest/2026-11.md`), application §5 (ADR / PRD / catalogue) ; base Pocock figée proposée `@4ae2317`
- **Lot 2a (méthode)** : structure méthode dans le template — ADR embarqués, `AGENTS-core`, templates issue/PR, scripts kit (`expose-skills`, `check-skills-exposure`, `check-reference`, …), sync `CONTEXT.md` → `.kit/GLOSSARY-kit.md`
- **Lot 2b** : 14 skills Matt Pocock intacts sous `.kit/skills/pocock/` (freeze `mattpocock/skills@4ae2317`), exposition Cursor/Claude
- **Lot 2c** : 10 skills Phardev (`caveman`, `scope-guard`, `kit-proposal`, `kit-harvest`, `start-issue`, `to-issues`, `intake`, `data-model`, `recette`, `client-report`)
- Règle AGENTS-core « Skills d'entrée » (`to-issues` / `start-issue` plutôt que Pocock seuls)
- Exposition des skills (`.cursor/skills/`, `.claude/skills/`) + checks d'exposition
- `check-reference.mjs` pour la conformité des docs de référence

### Changed

- Inversion glossaire : `GLOSSARY.md` = vocabulaire projet (écrit par Pocock) ; `CONTEXT.md` = alias ; kit embarqué `.kit/GLOSSARY-kit.md`

## [0.1.0] — 2026-11-11

### Added

- Template Copier (`copier.yml` + `template/`) avec questions : `project_name`, `hosting` (obligatoire), `apps`, `domain`, `preset_site_public`
- Squelette projet généré : `AGENTS.md`, `AGENTS.local.md`, `kit.config.ts`, pnpm + Turborepo, Node 24, apps conditionnelles (`web` / `api` / `worker` / `mobile`), `packages/config` (ESLint flat + typescript-eslint) et `packages/core` (stub)
- Verrouillage kit : `.kit/kit.lock` (version + chemins + sha256), `.kit/scripts/check-kit-lock.mjs` (Node pur), détection des fichiers `.kit/` absents du lock
- `scripts/build-kit-lock.mjs` (+ `--check`) pour recalculer / valider le lock du template
- `.github/CODEOWNERS` généré (`.kit/**`, `.copier-answers.yml`, `/.github/CODEOWNERS` → `@Piamias-Victor`)
- Tests `node:test` du check de verrouillage (copie temporaire)
- CI self-test (`.github/workflows/kit-self-test.yml`) : job `kit` + matrice `generate` (`web`/`client` et `web+api+worker`/`phardev`), actions épinglées par SHA, Copier `9.19.1`, test négatif de modification `.kit/`

[Unreleased]: https://github.com/phardev/phardev-kit/compare/v1.0.0-rc.7...HEAD
[1.0.0-rc.7]: https://github.com/phardev/phardev-kit/compare/v1.0.0-rc.6...v1.0.0-rc.7
[1.0.0-rc.6]: https://github.com/phardev/phardev-kit/compare/v1.0.0-rc.5...v1.0.0-rc.6
[1.0.0-rc.5]: https://github.com/phardev/phardev-kit/compare/v1.0.0-rc.4...v1.0.0-rc.5
[1.0.0-rc.4]: https://github.com/phardev/phardev-kit/compare/v1.0.0-rc.3...v1.0.0-rc.4
[1.0.0-rc.3]: https://github.com/phardev/phardev-kit/compare/v1.0.0-rc.2...v1.0.0-rc.3
[1.0.0-rc.2]: https://github.com/phardev/phardev-kit/compare/v1.0.0-rc.1...v1.0.0-rc.2
[1.0.0-rc.1]: https://github.com/phardev/phardev-kit/compare/v0.3.0...v1.0.0-rc.1
[0.3.0]: https://github.com/phardev/phardev-kit/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/phardev/phardev-kit/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/phardev/phardev-kit/releases/tag/v0.1.0
