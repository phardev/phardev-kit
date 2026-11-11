# Catalogue des skills du kit

Règles (ADR-0027, ADR-0028) :
- Les skills externes sont copiés dans `.kit/skills/vendor/<éditeur>/` à un **commit figé**, **relus avant ajout**, mis à jour seulement lors d'une récolte kit.
- Uniquement des éditeurs de confiance : l'éditeur officiel de l'outil, ou Trail of Bits.
- En cas de contradiction : **ADR du kit > AGENTS.local.md > skill externe**.
- Les colonnes « Commit figé » et « Relu le » sont remplies au Lot 10.

## 1. Skills Matt Pocock (méthode)

Source : `github.com/mattpocock/skills` → `.kit/skills/pocock/`

| Skill | Étape | Commit figé | Relu le |
|---|---|---|---|
| Liste exacte à confirmer par Victor (tdd, caveman, to-prd, grill-with-docs, …) | toutes | | |

## 2. Skills externes sélectionnés

| Éditeur | Source | Skills retenus | Exclus | Pourquoi | Commit figé | Relu le |
|---|---|---|---|---|---|---|
| Vercel | `github.com/vercel-labs/agent-skills` | `react-best-practices`, `web-design-guidelines` | `vercel-deploy-claimable` | perf React / Next.js ; audit UI accessibilité / UX | | |
| Anthropic | `github.com/anthropics/skills` | `frontend-design`, `skill-creator` | le reste | design non générique ; écrire et tester nos skills | | |
| Supabase | `github.com/supabase/agent-skills` | `supabase-postgres-best-practices` | notes propres à Supabase | requêtes, connexions, RLS, schéma, verrous | | |
| Better Auth | `github.com/better-auth/skills` | pack officiel | — | bonnes pratiques de la brique d'auth (ADR-0006) | | |
| Expo | `github.com/expo/skills` | `expo-overview`, `expo-router`, `expo-data-fetching`, `expo-design-system`, `expo-upgrade`, `eas-app-stores`, `eas-update`, `eas-workflows` | `eas-hosting` | publication, OTA, signature (ADR-0026) — **v1.1** | | |
| AWS | `github.com/aws/agent-toolkit-for-aws` | sélection : IAM, déploiement serverless, RDS, dépannage CloudFormation | services non utilisés | procédures testées, erreurs courantes | | |
| Currents | `github.com/currents-dev/playwright-best-practices-skill` | `playwright-best-practices` | — | tests fiables, flaky, sharding (ADR-0015) | | |
| Trail of Bits | `github.com/trailofbits/skills` | `differential-review`, `insecure-defaults`, `sharp-edges`, `supply-chain-risk-auditor`, `static-analysis`, `agentic-actions-auditor`, `property-based-testing`, `second-opinion` | smart contracts, C/C++, Rust, reverse, malware | revue de sécurité ; `insecure-defaults` vise les fallbacks type BE-06 ; audit des workflows GitHub Actions | | |

## 3. Skills Phardev (à écrire)

| Skill | Étape | ADR | Lot | Version |
|---|---|---|---|---|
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

### Rôle des 5 skills métier ajoutés

- **`scope-guard`** : compare chaque demande nouvelle au périmètre figé (référence d'intake) ; signale « hors périmètre → avenant ».
- **`recette`** : génère le plan de recette depuis les critères d'acceptation des issues, puis le prompt de correction des tests en KO.
- **`client-report`** : point d'avancement hebdomadaire pour le client (fait, en cours, jalons, attentes côté client), tiré de GitHub et du rétroplanning.
- **`rgpd`** : registre des traitements depuis la classification des colonnes ; préparation de l'AIPD quand le traitement l'exige.
- **`incident`** : déroule le runbook pendant un incident et rédige le compte rendu post-incident pour le client.
