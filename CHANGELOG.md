# Changelog

Toutes les versions notables de **phardev-kit** sont documentées ici.

Le format s'inspire de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/),
et ce projet adhère au [Semantic Versioning](https://semver.org/lang/fr/).

Les versions du kit sont publiées comme **tags git sur `main`** (`v0.1.0`, …).

## [Unreleased]

## [1.0.0-rc.10] — 2026-12-05

### Fixed

- **OSV overrides** (#129) : `fast-xml-parser` **5.12.1** (GHSA-7cfw-w2rf-f3jc) et `minimatch` **11.0.8** (GHSA-cf2h-pxjq-68xw, GHSA-c859-jr93-m5j4) via `pnpm.overrides` template + kit.
- **Login lockout integration test** (#121 / 035 / #129) : `login-lockout.integration.test.ts` utilise `createAuthDb` / `AuthDb` (plus `{ client: sql }` nu) — débloque `typecheck` / `ci:local` jour 1.
- **`db:test:up` port conflict** (#117 / 031 / #129) : si le conteneur demandé écoute déjà le port, plus de faux positif `lsof` — `db:test:up` idempotent.
- **`expose-skills`** (#126 / 041 / #129) : no-op si les copies `.cursor` / `.claude` sont déjà byte-identiques à `.kit/skills` (plus de branche salie) ; `check-skills-exposure` tourne **avant** `expose-skills` dans `ci:local` / CI (divergence = échec, pas de heal silencieux).

### Added

- **`audit.extraMetaKeys` type `boolean`** (#116 / 030 / #131) : flags métier en `z.boolean()` (`dataClass: "interne"`) — plus besoin d’encoder `int` 0|1.
- **Worker `projectJobs`** (#118 / 032 / #131) : point d’extension optionnel sur `createWorkerRuntime` / `runWorkerTick` (après outbox/scheduled, timeout, erreurs code/nom seulement ; défaut = []).
- **`env:sync-db-port`** (#117 / 031 / #129) : script kit `.kit/scripts/db-test/env-sync-db-port.mjs` — refuse d’écrire un `.env` dont le realpath sort du checkout (isolation worktree).
- **`budgetExemptPrefixes`** (#120 / 034 / #129) : défaut `["docs/reference/"]` dans `kit.config` ; lu par `ci:budgets` (KIT-0024).
- **Journal `when` monotones** (#124 / 037 / #129) : `syncJournalFromSqlFiles` **échoue** si le journal existant a des `when` non croissants (fail-closed, pas de rewrite silencieux) ; les tags SQL **nouveaux** reçoivent un `when` qui s’insère sans casser la monotone. `db:migrate` refuse donc de corriger un journal cassé.
- **Worker `@repo/core`** (#119 / 033 / #129) : dépendance + `tsconfig` aligné (include `kit.config.ts`, plus de `rootDir`).
- **`passWithNoTests`** (#122 / 036 / #129) : `vitest.unit.config.ts` — apps sans unit tests ne font plus échouer `ci:local`.

### Mise à jour depuis rc.9

1. **035 lockout** — rien à patcher à la main (fichier kit) ; retirer tout contournement local du test si présent.
2. **031 port / env** — plus besoin de `docker rm` pour re-lancer `db:test:up` sur le même conteneur. Remplacer un éventuel `env:sync-db-port` projet par `pnpm env:sync-db-port` (kit) ; supprimer les wrappers locaux qui écrivaient hors worktree.
3. **041 skills** — `check-skills-exposure` tourne **avant** `expose-skills` dans `ci:local` / CI : une copie divergente fait échouer (pas de heal silencieux). Pour réaligner : `pnpm expose-skills` puis committer (source = `.kit/skills`).
4. **037 journal** — si `db:migrate` / sync refuse un journal non monotone, corriger **manuellement** uniquement les `when` (pas les SQL) puis relancer ; le sync **ne** bump **pas** les `when` déjà présents.
5. **036 vitest** — retirer `passWithNoTests` local redondant dans `vitest.unit.config.ts` s’il était déjà ajouté.
6. **034 budgets** — retirer le wrapper `scripts/ci-budgets-project.mjs` si présent ; remettre `"ci:budgets": "node .kit/scripts/ci/budgets.mjs"` ; optionnel : ajuster `budgetExemptPrefixes` dans `kit.config.ts`.
7. **033 worker** — `pnpm install` ; vérifier `apps/worker` typecheck.
8. **Overrides fast-xml-parser et minimatch** — `copier update` puis `pnpm install`. Si le projet a déjà `fast-xml-parser` 5.12.1 / `minimatch` 11.0.8 en overrides : rien à faire.
9. **030 boolean** — déclarer les flags dans `kitConfig.audit.extraMetaKeys` avec `{ type: "boolean", dataClass: "interne" }` ; retirer l’encodage local `int` 0|1 si présent.
10. **032 projectJobs** — remplacer un second scheduler / `setInterval` maison (file métier hors outbox) par `projectJobs` sur le runtime kit. Cas type : file des **relances manuelles** + **finalisation des annulations**.

    **Avant** (dans `apps/worker`, à côté de `createWorkerRuntime`) :

    ```ts
    // Anti-chevauchement + timeout maison — à retirer
    let busy = false;
    setInterval(() => {
      if (busy) return;
      busy = true;
      const ac = new AbortController();
      const timer = setTimeout(() => ac.abort(), 5_000);
      void claimManualRelaunches(sql)
        .then(() => finalizeCancellations(sql))
        .finally(() => {
          clearTimeout(timer);
          busy = false;
        });
    }, 1_000);
    ```

    **Après** :

    ```ts
    import { createWorkerRuntime } from "@repo/integrations/worker";
    import { claimManualRelaunches, finalizeCancellations } from "@repo/core";

    const runtime = createWorkerRuntime({
      env,
      projectJobs: [
        {
          name: "manualRelaunches",
          timeoutMs: 5_000,
          run: async (sql, signal) => {
            if (signal.aborted) return;
            await claimManualRelaunches(sql);
          },
        },
        {
          name: "finalizeCancellations",
          timeoutMs: 5_000,
          run: async (sql, signal) => {
            if (signal.aborted) return;
            await finalizeCancellations(sql);
          },
        },
      ],
    });
    ```

    **À retirer** : le `setInterval` / second scheduler ; le flag `busy` (anti-chevauchement) — le kit sérialise déjà via `tickChain` ; le `AbortController` / `setTimeout` maison — utiliser `timeoutMs` + `signal` fournis par le runtime ; tout poll métier qui doublonne outbox/scheduled. Conserver uniquement la logique métier (`claim…` / `finalize…`) dans `@repo/core` (ou package projet), appelée depuis `run(sql, signal)`. Si aucune file hors outbox : ne rien passer (`projectJobs` omis = aucun job).

## [1.0.0-rc.9] — 2026-11-30

### Added

- **`kitConfig.audit.extraMetaKeys`** (#107 / kit-proposal 026 / #112) : point d’extension projet pour enrichir l’allowlist `audit.audit_log.meta` (types bornés `string` | `uuid` | `uuid[]` | `int` | `string[]`, max 32 clés, chaque clé déclare `dataClass` — seule valeur acceptée : `"interne"` ; `personnel` / `sensible` refusés à la config ; pas de collision avec les clés kit, jamais de PII). `configureAuditExtraMeta` / `bootAuditExtraMeta` / `createProjectCore({ auditExtraMetaKeys })` au boot (`undefined` = no-op, ne remet pas à zéro un boot précédent). ADR-0008.
- **Méthode pilotage multi-agents** (#111 / kit-proposal 029 / #114) : `docs/methode/pilotage-multi-agents.md` (worktree Desktop, cycle revue/delta, **Rôle de l’architecte**) ; puces AGENTS-core ; `start-issue` / `pr-review` (« Après la revue ») ; section **`## Consignes agent`** (issue form + sync check).

### Changed

- **Base de test par projet** (#108 / kit-proposal 027 / #110) : plus de conteneur/port partagés (`phardev-project-db-test` / `54330`). Question Copier `db_test_port` (défaut = hash stable `sha256(project_name)` dans **54331–54999**, modifiable) ; conteneur `<project_name>-db-test` ; verrou `ci:local` propre au slug. Override runtime : `PHARDEV_DB_TEST_PORT`. Kit self-test reste sur `:54329` / `phardev-kit-db-test`.
- **Login web custom** (#106 / kit-proposal 025 / #114) : Copier `_skip_if_exists` sur `apps/web/src/app/login/page.tsx` + `login-form*` ; README gabarit vs vue projet (knip / budgets). Un projet avec sa propre vue peut supprimer le form mort sans qu’un update le recrée.
- **Tests lockout projet** (#109 / kit-proposal 028 / #114) : `packages/auth/src/login-lockout.integration.test.ts` (fingerprint, UPSERT concurrent, purge) ; `ci:local` lance les intégration `packages/auth` dès que `packages/auth` **ou** `packages/db` est touché ; `AUTH_DATABASE_URL` posé par le setup Vitest.
- **Anonymisation docs** : ADR / PRD — retrait des noms de produits tiers identifiants (API RH, recrutement, prélèvement, SaaS métier, ESP, référentiel produits ; « rapport d’audit externe » à la place des sigles cabinet).

### Mise à jour depuis rc.8

1. **Base de test propre au projet (027)** — `pnpm db:test:down` ; `docker rm -f phardev-project-db-test` s’il traîne ; `copier update` en répondant à `db_test_port` (le défaut proposé convient) ; `pnpm db:test:up`. Aligner scripts locaux (`recette:up`, seeds, docs) qui hardcodent `54330` / `phardev-project-db-test` sur `getDbPort()` / `kitConfig.dbTest.port` (ou `PHARDEV_DB_TEST_PORT`).
2. **Extension de l’audit (026)** — remplacer tout `INSERT` direct dans `audit.audit_log` (ou meta libre) par une déclaration + le writer kit.

   **Avant** (interdit) :

   ```sql
   INSERT INTO audit.audit_log (id, action, result, meta)
   VALUES (gen_random_uuid(), 'dossier.transition', 'allowed',
           jsonb_build_object('previousFlag', 'draft', 'objectId', $1));
   ```

   **Après** — déclarer dans `kit.config.ts` :

   ```ts
   audit: {
     extraMetaKeys: {
       previousFlag: { type: "string", max: 64, dataClass: "interne" },
       objectId: { type: "uuid", dataClass: "interne" },
     },
   },
   ```

   puis écrire via le writer (`bootAuditExtraMeta` / `createProjectCore` déjà câblés) :

   ```ts
   await audit.write({
     action: "dossier.transition",
     result: "allowed",
     meta: { previousFlag: "draft", objectId },
   });
   // ou insertAuditLog(tx, { … }) dans la même transaction que l’action
   ```

   Supprimer l’INSERT brut. Ne jamais déclarer `dataClass: "personnel"` / `"sensible"` sur une clé meta (refusé).
3. **Formulaire de login (025)** — si le projet a déjà une vue login (`LoginView` ou équivalent) : supprimer `apps/web/src/app/login/login-form.tsx` / `login-form-submit.ts` (+ test unitaire) s’ils ne sont plus importés ; retirer les exemptions knip / filtres budgets associés. Après update Copier, ces chemins ne sont plus réécrits (`_skip_if_exists`). Lire `apps/web/src/app/login/README.md`.
4. **Tests lockout (028)** — après update, retirer d’éventuels tests lockout **locaux** en doublon du gabarit. Les preuves tournent via `ci:local` projet seulement si `packages/auth` ou `packages/db` change.
5. **Méthode de pilotage (029)** — adopter `~/Desktop/<repo>-<N>` et la section **`## Consignes agent`** sur les **nouvelles** issues ; lier `docs/methode/pilotage-multi-agents.md` depuis `AGENTS.local.md` si utile. Les issues déjà ouvertes n’ont pas besoin d’être réécrites.

Anonymisation docs : rien à faire côté code projet ; les ADR embarqués (`.kit/adr/`) se mettent à jour avec le kit. Ne pas réintroduire de noms de produits clients dans les docs kit.

## [1.0.0-rc.8] — 2026-11-27

### Added

- **`withAdminRole`** (#91 / kit-proposal 017 / #104) : seul chemin kit qui pose `app.role=admin`. Prend une **`VerifiedSession` brandée** (même type F-02, pas d’ids en clair) et refuse tout rôle ≠ `admin` avant `begin` ; `orgId` / `userId` lus depuis cette session. `withTenant` / `withTenantFromSession` **refusent** `role === "admin"` avant toute requête. `runPrivateAction` route les sessions `admin` via `withAdminRole` et écrit l’audit **allowed** **dans la même transaction** que l’action (échec action → pas d’audit ; échec audit → pas d’action).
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

### Mise à jour depuis rc.7

1. **`git rm --cached apps/web/next-env.d.ts`** — ajouter `apps/web/next-env.d.ts` au `.gitignore` projet, puis retirer du suivi ; Next le régénère au prochain `next dev` / `build`.
2. **Retrait de l’appel local `configureAppRoles`** — le template boote via `instrumentation` / `bootWebAppRoles` ; un double appel ne plante pas (écrasement), mais un seul chemin reste plus clair. Vérifier le rendu Copier sur un `instrumentation.ts` déjà patché.
3. **Retour au `distDir` par défaut** — si le projet avait déplacé le `distDir` Next hors `apps/` (contournement 019), le ramener au défaut.
4. **`tokens.css`** — lancer `pnpm --filter @repo/ui generate:tokens` ; committer `packages/ui/src/project/generated-tokens.css` ; Copier ne réécrase pas `tokens.css` / `generated-tokens.css` (`_skip_if_exists`). Retirer les contournements `*-vars.css` qui dupliquaient le thème.
5. **`e2e.enabled=false` par défaut** — ajouter `e2e: { enabled: false }` dans `kit.config` ; passer à `true` seulement si Playwright est voulu en CI / `test:e2e*`. Le `ci:local` kit ne lance jamais de navigateur.
6. **PG17 requis** — vérifier la version Postgres **avant** les migrations (`server_version_num` ≥ 17). Message kit explicite si &lt; 17 ; un cluster trop vieux échoue aussi sur `ALTER ROLE … transaction_timeout`.
7. **Migrations `0009` à `0011`** — `db:migrate` applique **`0009_kit_roles_idempotent`** → **`0010_kit_login_lockout_fingerprint`** → **`0011_kit_transaction_timeout`**. Les migrations projet suivantes démarrent **après `0011`** (ex. `0012_…`). Les `0000` / `0001` / `0007` ne changent pas. Aligner ou retirer les `transaction_timeout` / lockout locaux en doublon ; poser `timeouts` et `totpIssuer` dans `kit.config` ; retirer les enveloppes `wrapActionTimeout` / `TimeoutError` locales.
8. **Lectures admin via `withAdminRole` avec une session vérifiée** — remplacer `withTenant(sql, session.orgId, "admin", …)` par `withAdminRole(sql, session, …)` (`VerifiedSession` brandée, pas d’ids en clair). Retirer le `set_config('app.user_id')` redondant ; garder `app.admin_read` / audit dans la même tx. Mettre à jour la garde CI (`ALLOWED_TS` → `withAdminRole`). Les `defineAction` admin kit posent déjà l’audit allowed dans le même `begin`.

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

[Unreleased]: https://github.com/phardev/phardev-kit/compare/v1.0.0-rc.10...HEAD
[1.0.0-rc.10]: https://github.com/phardev/phardev-kit/compare/v1.0.0-rc.9...v1.0.0-rc.10
[1.0.0-rc.9]: https://github.com/phardev/phardev-kit/compare/v1.0.0-rc.8...v1.0.0-rc.9
[1.0.0-rc.8]: https://github.com/phardev/phardev-kit/compare/v1.0.0-rc.7...v1.0.0-rc.8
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
