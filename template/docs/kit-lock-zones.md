# Zones kit.lock — verrouillage et zones projet

Réf. ADR-0020. Contrôle runtime : `pnpm check-kit-lock` (projet généré) et
`node .kit/scripts/check-kit-lock-coverage.mjs`.

## Règle

1. **Seuls les fichiers listés dans `.kit/kit.lock` sont verrouillés** : toute
   modification d’empreinte → échec avec « fais une kit-proposal ».
2. Sous un **chemin kit** (préfixes ci-dessous), un fichier **absent** du lock
   échoue — sauf s’il est dans une **zone projet** explicite.
3. Hors chemin kit (`apps/`, `docs/`, etc.) : libre (budgets / garde-fous
   restent applicables).

Le contrôle de couverture tourne **dans chaque projet généré** via
`check-kit-lock` (job `kit-guards` du `ci.yml` template), pas seulement dans
la CI du repo kit.

## Chemins kit (couverture obligatoire)

| Préfixe | Rôle |
|---------|------|
| `.kit/` | Méthode, scripts, skills, ADR embarqués |
| `.github/workflows/` | CI de référence |
| `packages/auth/` | Auth kit |
| `packages/config/` | Linters / tsconfig partagés |
| `packages/core/src/engine/` | Moteur d’actions |
| `packages/db/src/` | Socle DB (hors schéma métier) |
| `packages/integrations/` | Socle outbox / webhooks / adaptateurs kit |
| `packages/ui/` | Design system kit |

Source : `template/.kit/scripts/kit-lock-coverage.mjs` (`KIT_COVERAGE_PREFIXES`).

## Zones projet (nouveaux fichiers OK sans kit-proposal)

| Zone | Usage |
|------|--------|
| `packages/db/src/schema/` | Tables / schéma métier du projet (`schema/index.ts` + modules ; branché dans `drizzle.config` + `lint:schema`) |
| `packages/core/**` **hors** `src/engine/` | Actions et règles métier (`src/project/`, …) |
| `packages/integrations/src/adapters/` | Adaptateurs propres au projet |
| `packages/ui/src/project/` | Composants UI + thèmes projet (`<id>-theme.ts` ou `themes/<id>.ts`, via `kitConfig.ui.activeTheme`) + CSS généré `generated-tokens.css` (#88) |

`packages/core` hors `engine/` n’est **pas** un préfixe de couverture : les
nouveaux fichiers y passent sans être dans le lock. Les trois autres zones
ci-dessus sont sous préfixe kit et figurent dans
`KIT_COVERAGE_PROJECT_ALLOWLIST` / `LOCKED_PREFIX_EXCLUDES`.

## Exemples

| Action | Résultat |
|--------|----------|
| Ajouter `packages/db/src/schema/invoice.ts` | OK |
| Ajouter `packages/core/src/project/create-invoice.ts` | OK |
| Ajouter `packages/integrations/src/adapters/stripe/client.ts` | OK |
| Ajouter `packages/ui/src/project/InvoiceBadge.tsx` | OK |
| Ajouter `packages/ui/src/project/projet-pilote-theme.ts` + `ui.activeTheme: "projet-pilote"` | OK (sans kit-proposal) |
| Modifier `packages/ui/src/tokens/themes/default.ts` (lock) | Échec → kit-proposal |
| Modifier un fichier listé dans `kit.lock` | Échec → kit-proposal |
| Ajouter `packages/auth/src/orphan.ts` | Échec → kit-proposal |
