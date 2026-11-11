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

| Éditeur | Source | Skills retenus | Exclus | Pourquoi | Commit figé | Relu le |
|---|---|---|---|---|---|---|
| Vercel | `github.com/vercel-labs/agent-skills` | `vercel-react-best-practices`, `web-design-guidelines`, `vercel-composition-patterns` ; **v1.1** : `vercel-react-native-skills` | `deploy-to-vercel`, `vercel-cli-with-tokens`, `vercel-optimize`, `vercel-deploy-claimable` | perf / composition / a11y UI ; RN pour mobile ; prod = AWS (ADR-0009) | | |
| Anthropic | `github.com/anthropics/skills` | `frontend-design`, `skill-creator` | le reste | design non générique ; écrire et tester nos skills | | |
| Supabase | `github.com/supabase/agent-skills` | `supabase-postgres-best-practices` | notes propres à Supabase | requêtes, connexions, RLS, schéma, verrous | | |
| Better Auth | `github.com/better-auth/skills` | pack officiel | — | bonnes pratiques de la brique d'auth (ADR-0006) | | |
| Expo | `github.com/expo/skills` | `expo-overview`, `expo-router`, `expo-data-fetching`, `expo-design-system`, `expo-upgrade`, `eas-app-stores`, `eas-update`, `eas-workflows` | `eas-hosting` | publication, OTA, signature (ADR-0026) — **v1.1** | | |
| AWS | `github.com/aws/agent-toolkit-for-aws` | sélection : IAM, déploiement serverless, RDS, dépannage CloudFormation | services non utilisés | procédures testées, erreurs courantes | | |
| Currents | `github.com/currents-dev/playwright-best-practices-skill` | `playwright-best-practices` | — | tests fiables, flaky, sharding (ADR-0015) | | |
| Trail of Bits | `github.com/trailofbits/skills` | `differential-review`, `insecure-defaults`, `sharp-edges`, `supply-chain-risk-auditor`, `static-analysis`, `agentic-actions-auditor`, `property-based-testing`, `second-opinion` | smart contracts, C/C++, Rust, reverse, malware | revue de sécurité ; `insecure-defaults` vise les fallbacks type BE-06 ; audit des workflows GitHub Actions | | |

**Hors socle (éditeurs non officiels, ADR-0028)** — à évaluer pour le preset `site-public` : `coreyhaines31/marketingskills` (`copywriting`, `cro`, `marketing-psychology`), `thisisahsaniqbal/nextjs-seo-audit` (ou skill Phardev `seo`).

## 3. Skills Phardev (à écrire)

| Skill | Étape | ADR | Lot | Version |
|---|---|---|---|---|
| `caveman` | tout le projet | 0027 | 2 | v1.0 |
| `intake` (mode référence) | démarrage | 0024 | 2 | v1.0 |
| `data-model` | conception | 0005 | 2 | v1.0 |
| `adr` | conception | — | 2 | v1.0 |
| `to-issues` (risque + dépendances) | découpage | 0019 | 2 | v1.0 |
| `issue-to-prompt` | découpage | 0019 | 2 | v1.0 |
| `security-baseline` | dev | 0006, 0007, 0008 | 2 | v1.0 |
| `integration` | dev | 0022 | 2 | v1.0 |
| `ui-patterns` | dev | 0021 | 2 | v1.0 |
| `perf-check` | revue | 0016 | 5 | v1.0 |
| `pre-audit` | jalon | 0025 | 3 | v1.0 |
| `prod-ready` | prod | 0023 | 3 | v1.0 |
| `runbook` | prod | 0023 | 8 | v1.0 |
| `kit-proposal` | kit | 0020 | 2 | v1.0 |
| `kit-harvest` | kit | 0020 | 2 | v1.0 |
| `scope-guard` | tout le projet | 0024 | 2 | v1.0 |
| `recette` | jalon | — | 2 | v1.0 |
| `client-report` | hebdo | — | 2 | v1.0 |
| `rgpd` | conception / prod | 0008 | 4 | v1.0 |
| `incident` | prod | 0023 | 8 | v1.0 |
| `mobile-guide` | dev | 0026 | — | v1.1 |
| `seo` (preset `site-public`) | dev | — | — | plus tard |

### Rôle des skills métier / communication

- **`caveman`** : niveaux `lite` (défaut) / `full` ; concis en chat seulement ; prose normale pour CR/PR, docs, client, erreurs citées, bases / déploiement / secrets / irréversible ; code intact ; français (ADR-0027).
- **`scope-guard`** : compare chaque demande nouvelle au périmètre figé (référence d'intake) ; signale « hors périmètre → avenant ».
- **`recette`** : génère le plan de recette depuis les critères d'acceptation des issues, puis le prompt de correction des tests en KO.
- **`client-report`** : point d'avancement hebdomadaire pour le client (fait, en cours, jalons, attentes côté client), tiré de GitHub et du rétroplanning.
- **`rgpd`** : registre des traitements depuis la classification des colonnes ; préparation de l'AIPD quand le traitement l'exige.
- **`incident`** : déroule le runbook pendant un incident et rédige le compte rendu post-incident pour le client.
