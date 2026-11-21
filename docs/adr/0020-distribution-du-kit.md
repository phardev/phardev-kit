# ADR-0020 — Distribution et évolution du kit

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Quatre variantes de la méthode coexistent dans le workspace. Il faut deux types d'évolution : spécifique au projet ou structurelle (profite aux suivants).

## Décision

- **Copier** (open source, gratuit) : `copier copy` pour créer un projet, `copier update` pour le mettre à jour (fusion 3 voies, conflits en PR).
- Questions de création : nom, `hosting`, apps (`web`, `api`, `worker`, `mobile`), domaine, preset optionnel `site-public`.
- **Fichiers kit verrouillés** : uniquement ceux **listés** dans `.kit/kit.lock` (empreinte). `check-kit-lock` (projets générés + CI kit) échoue si empreinte divergente **ou** si un fichier sous un chemin kit n’est pas dans le lock hors zone projet. Chemins kit : `.kit/`, workflows, `packages/auth`, `packages/config`, `packages/core/src/engine`, socle `packages/db` / `integrations` / `ui`. Détail : `docs/kit-lock-zones.md`.
- **Zones projet** (nouveaux fichiers OK sans kit-proposal) : `packages/db/src/schema/`, `packages/core/**` hors `src/engine/`, `packages/integrations/src/adapters/`, `packages/ui/src/project/` ; aussi `AGENTS.local.md`, `docs/`, `apps/`.
- **Points d'extension** via `kit.config.ts` (budgets perf, rôles, liste blanche publique, seuils). Défauts documentés (à brancher dans le template en session 2a) :
  - `maxFileLines` : **100**
  - `maxFunctionLines` : **30**
  - `maxCognitiveComplexity` : **15** (référence audit F-23)
- **Spécifique ou structurel ?** Un mot du métier → spécifique. « Je le voudrais dès le jour 1 du prochain projet » → structurel.
- Structurel : skill `kit-proposal` → `docs/kit-proposals/NNN.md` + issue dans `phardev-kit` ; application locale via un point d'extension en attendant.
- **Récolte kit** chaque vendredi (30 min) ; semver + CHANGELOG.
- Renovate ouvre automatiquement la PR `copier update` dans chaque projet actif.
- **Le kit se teste lui-même** : sa CI génère un projet test sur plusieurs combinaisons et lui fait passer toute la CI ; pas de publication en cas d'échec.

## Conséquences

- Plus de dérive entre projets.
- Frustrant quand on est pressé : compensé par les points d'extension.

## Alternatives rejetées

- Copier-coller manuel ou git subtree : rejetés (pas de mise à jour propre).

## Références

Session 1 — matrice de présence et contradictions. Harvest `docs/harvest/2026-11.md`. F-23.

## Historique

- **2026-11-21** — Point d'extension `kitConfig.ui.activeTheme` (#76 / kit-proposal 010) : `generate:tokens` résout `packages/ui/src/project/<id>-theme.ts` → `project/themes/<id>.ts` → `tokens/themes/<id>.ts` ; branding jour 1 sans fork des tokens kit.lock.
- **2026-11-20** — Couverture `kit.lock` dans les projets générés (`check-kit-lock`) : zones projet explicites documentées (`docs/kit-lock-zones.md`) ; seuls les fichiers du lock sont verrouillés, nouveaux fichiers en zone projet autorisés.
- **2026-11-11** — harvest 2026-11 : défauts documentés des seuils `kit.config.ts` (100 / 30 / 15).
