# Catalogue des skills du kit

Règles (ADR-0027, ADR-0028) :
- Les skills externes sont copiés dans `.kit/skills/vendor/<éditeur>/` à un **commit figé**, **relus avant ajout**, mis à jour seulement lors d'une récolte kit.
- Uniquement des éditeurs de confiance : l'éditeur officiel de l'outil, ou Trail of Bits.
- En cas de contradiction : **ADR du kit > AGENTS.local.md > skill externe**.
- Les colonnes « Commit figé » et « Relu le » sont remplies au Lot 10 (vendor) / Lot 2 (pocock).
- Étapes de la méthode : tableau dans ADR-0027.

## 1. Skills Matt Pocock (méthode)

Source : `github.com/mattpocock/skills` @ `4ae2317ddb22b046e26455e4f9c9b3aaaf62212d` → `.kit/skills/pocock/` (intacts).

Liste retenue ci-dessous (relecture Lot 2 session 2b).

### Retenus

Un skill par rôle d'étape ; en cas de doublon, un seul conservé — sauf `grilling`, requis comme dépendance de `grill-with-docs`, `triage` et `improve-codebase-architecture`.

| Skill | Étape (ADR-0027) | Pourquoi celui-ci |
|---|---|---|
| `grill-with-docs` | conception | Grill qui produit GLOSSARY/ADR (orchestre `grilling` + `domain-modeling`) |
| `grilling` | conception | Moteur de grill par rounds (dépendance de `grill-with-docs`, `triage`, `improve-codebase-architecture`) |
| `domain-modeling` | conception | Langage ubiquitaire / modèle |
| `to-spec` | conception | Spec / PRD depuis la conversation (ex-`to-prd`) |
| `prototype` | conception | Prototype jetable avant engagement |
| `codebase-design` | conception | Forme des modules / seams |
| `to-tickets` | découpage | Issues depuis la spec (ex-`to-issues`) |
| `triage` | découpage | Machine à états des labels |
| `tdd` | dev | Boucle red-green sur `core` |
| `implement-spec` | dev | Implémentation pilotée par la spec (vs `implement` générique) |
| `diagnosing-bugs` | dev | Diagnostic discipliné (ex-`diagnose`) |
| `code-review` | revue | Revue avant merge |
| `pr` | revue | Ouverture / hygiène de PR |
| `improve-codebase-architecture` | revue | Opportunités d'approfondissement |

Commit figé (tous) : `4ae2317ddb22b046e26455e4f9c9b3aaaf62212d` · Relu le : **2026-11-11**

### Non retenus (disponibles upstream @ `4ae2317`)

| Skill | Raison |
|---|---|
| `setup-matt-pocock-skills` | Le kit fournit déjà `docs/agents/*` + `AGENTS.md` ; `disable-model-invocation` ignoré par Cursor → risque de réécriture de fichiers gérés par le kit |
| `handoff` | Relais = commentaire issue/PR (KIT-0019) ; sortie `/tmp` non partageable |
| `grill-me` | Doublon de `grill-with-docs` / `grilling` sans production de docs |
| `implement` | Doublon de `implement-spec` (moins aligné issue/spec) |
| `ask-matt` | Méta-aide ; pas une étape du cycle projet |
| `wayfinder` | Orientation ad hoc ; pas une étape |
| `wizard` | Bootstrap interactif ; redondant avec intake Phardev |
| `research` | Hors cycle forfait client v1 |
| `retro` | Hors cycle v1 |
| `to-questionnaire` | Hors parcours PRD → tickets |
| `wait-what` | Clarification ad hoc ; pas une étape |
| `setup-pre-commit` | Hooks locaux ; la vérité est la CI (ADR-0017) |
| `teach` | Pédagogie / cours |
| `writing-beats`, `writing-fragments`, `writing-shape`, `writing-for-agents` | Famille writing-* |
| `scaffold-exercises`, `migrate-to-shoehorn` | Skills de cours |
| `git-guardrails-claude-code`, `claude-handoff` | Spécifiques Claude Code |
| `loop-me`, `setup-ts-deep-modules`, `software-factory`, `chief-of-staff` | in-progress hors cycle kit v1 |
| `caveman` (Pocock) | Retiré d'upstream ; remplacé par skill **Phardev** `caveman` |

## 2. Skills externes sélectionnés

Emplacement template : `template/.kit/skills/vendor/<éditeur>/` (embarqué dans les projets générés).
Exception kit-only : `skills/kit/vendor/<éditeur>/` — exposé en dogfood dans ce repo seulement, **jamais** dans le template.

| Éditeur | Source | Skills retenus | Exclus | Pourquoi | Commit figé | Relu le |
|---|---|---|---|---|---|---|
| Vercel | `github.com/vercel-labs/agent-skills` | `vercel-react-best-practices`, `vercel-composition-patterns`, `vercel-react-native-skills` | `deploy-to-vercel`, `vercel-cli-with-tokens`, `vercel-optimize`, `vercel-deploy-claimable` ; **`web-design-guidelines`** (Lot 10 : déjà PR #31 / exception design) | perf / composition ; RN pour mobile ; prod = AWS (ADR-0009) | `1a2c79d4e6c4a2283dc2c614b6538cbe1ed5ca62` | **2026-11-18** |
| Anthropic | `github.com/anthropics/skills` | `skill-creator` (**kit-only** : `skills/kit/vendor/anthropic/`, avec scripts) | le reste ; **`frontend-design`** (Lot 10 : déjà PR #31 / exception design) | écrire et tester les skills du kit ; pas dans les projets cédés | `e4bb5d960d87126ff3b3a8af1a104b7db67560ba` | **2026-11-18** |
| Supabase | `github.com/supabase/agent-skills` | `supabase-postgres-best-practices` | notes / skill `supabase` propres à la plateforme | requêtes, connexions, RLS, schéma, verrous | `c9be0e931b7930f7d02126d04774d904c381e7d7` | **2026-11-18** |
| Better Auth | `github.com/better-auth/skills` | — | **pack entier exclu** | **aucune licence** publiée (tous droits réservés par défaut) — risque pour projets cédés ; **à revérifier** si une licence apparaît | `20c9e88a5c007461a703f1c213572b073196113e` (relevé) | **2026-11-18** |
| Expo | `github.com/expo/skills` | `expo-overview`, `expo-router`, `expo-data-fetching`, `expo-design-system`, `expo-upgrade`, `eas-app-stores`, `eas-update`, `eas-workflows` | `eas-hosting` | publication, OTA, signature (ADR-0026) — **v1.1** ; `eas-workflows` inclut `scripts/fetch.js` (doc) | `dfdebcc6c4c1bf7a9471cefd6b6f39c7ba6c884d` | **2026-11-18** |
| AWS | `github.com/aws/agent-toolkit-for-aws` | `aws-iam`, `aws-serverless`, `aws-database`, `aws-cloudformation` | autres services / `aws-deployment` (CodePipeline) | IAM, serverless, RDS (via database), dépannage CloudFormation | `f361f552612dbeedc9583ac467fbc697cea7c32a` | **2026-11-18** |
| Currents | `github.com/currents-dev/playwright-best-practices-skill` | `playwright-best-practices` | — | tests fiables, flaky, sharding (ADR-0015) | `0b75b5835a87de1fdd202ba965f3bc5a27738fdf` | **2026-11-18** |
| Trail of Bits | `github.com/trailofbits/skills` | `differential-review`, `sharp-edges`, `agentic-actions-auditor`, `property-based-testing`, `second-opinion` | smart contracts, C/C++, Rust, reverse, malware ; **`supply-chain-risk-auditor`** (doublon osv-scanner, Lot 7) ; **`static-analysis`** / semgrep / codeql / sarif-parsing (Semgrep en CI, Lot 7) ; **`insecure-defaults`** (pas au format skill ; AGENTS-core + validation d'env + `pr-review`) | revue de sécurité ; audit workflows GitHub Actions | `149d7b21f4067765b82e67029730b42d228ef4b4` | **2026-11-18** |

**Hors socle (éditeurs non officiels, ADR-0028)** — à évaluer pour le preset `site-public` : `coreyhaines31/marketingskills` (`copywriting`, `cro`, `marketing-psychology`), `thisisahsaniqbal/nextjs-seo-audit` (ou skill Phardev `seo`).

## 3. Skills Phardev

| Skill | Étape | ADR | Lot | Version | Statut |
|---|---|---|---|---|---|
| `caveman` | tout le projet | 0027 | 2 | v1.0 | écrit (2c) |
| `intake` (mode référence) | démarrage | 0024 | 2 | v1.0 | écrit (2c) |
| `data-model` | conception | 0005 | 2 | v1.0 | écrit (2c) |
| `to-issues` (risque + dépendances) | découpage | 0019 | 2 | v1.0 | écrit (2c) |
| `start-issue` | découpage / dev | 0019, 0027 | 2 | v1.0 | écrit (2c) — remplace `issue-to-prompt` |
| `kit-proposal` | kit | 0020 | 2 | v1.0 | écrit (2c) |
| `kit-harvest` | kit | 0020 | 2 | v1.0 | écrit (2c) |
| `scope-guard` | tout le projet | 0024 | 2 | v1.0 | écrit (2c) |
| `recette` | jalon | — | 2 | v1.0 | écrit (2c) |
| `client-report` | hebdo | — | 2 | v1.0 | écrit (2c) |
| `security-baseline` | dev | 0006, 0007, 0008 | 4 | v1.0 | avec le code (Lot 4) |
| `integration` | dev | 0022 | 6 | v1.0 | écrit (Lot 6) |
| `ui-patterns` | dev | 0021 | 9 | v1.0 | avec le code (Lot 9) |
| `perf-check` | revue | 0016 | 5 | v1.0 | à écrire |
| `pre-audit` | jalon | 0025 | 3 | v1.0 | écrit (Lot 3) |
| `pr-review` | revue | 0018, 0019 | — | v1.0 | écrit — remplace Bugbot |
| `prod-ready` | prod | 0023 | 3 | v1.0 | écrit (Lot 3) — scripts AWS testés Lot 8 |
| `runbook` | prod | 0023 | 8 | v1.0 | à écrire |
| `rgpd` | conception / prod | 0008 | 4 | v1.0 | à écrire |
| `incident` | prod | 0023 | 8 | v1.0 | à écrire |
| `mobile-guide` | dev | 0026 | — | v1.1 | plus tard |
| `seo` (preset `site-public`) | dev | — | — | plus tard | plus tard |

### Retirés du catalogue Phardev

| Skill | Raison |
|---|---|
| `adr` | Les ADR et le glossaire sont produits par le skill Pocock `domain-modeling` (appelé notamment depuis `data-model` et `grill-with-docs`). |
| `issue-to-prompt` | Remplacé par `start-issue` (lit l'issue + docs AGENTS-core, worktree/branche, `implement-spec`, CR standard). |

### Rôle des skills métier / communication

- **`caveman`** : activation explicite seulement ; niveaux `lite` (défaut) / `full` ; concis en chat seulement ; prose normale pour CR/PR, docs, client, erreurs citées, bases / déploiement / secrets / irréversible ; code intact ; français (ADR-0027).
- **`scope-guard`** : compare chaque demande nouvelle au périmètre figé ; signale (ne refuse jamais) ; classement + référence + ligne d'avenant ; décision Victor.
- **`start-issue`** : entrée unique pour travailler une issue (pas `implement-spec` seul) ; worktree Cursor ou `feature/<n>-<slug>` ; PR sans merge ; timebox / conditions d'arrêt ; CR standard.
- **`pr-review`** : revue indépendante d'une PR (nouveau chat, autre famille de modèles) ; wrap Pocock `code-review` + vérifs Phardev ; seule écriture = commentaire PR ; remplace Bugbot (ADR-0018).
- **`to-issues`** : wrap de `to-tickets` + risque + « bloquée par » + titres lus depuis `.kit/rules/issue-body-sections.md`.
- **`recette`** : plan dans `docs/recette/<jalon>.md` sur staging (jamais prod) ; KO → `to-issues` ; KO isolé → issue directe avec titres `issue-body-sections.md`.
- **`client-report`** : point hebdo client en prose FR ; l'agent rédige seulement, Victor envoie ; GitHub lecture seule ; aucun secret / PII / détail de faille.
- **`rgpd`** : registre des traitements depuis la classification des colonnes ; préparation de l'AIPD quand le traitement l'exige.
- **`incident`** : déroule le runbook pendant un incident et rédige le compte rendu post-incident pour le client.
