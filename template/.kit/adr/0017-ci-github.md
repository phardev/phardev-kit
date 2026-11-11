# ADR-0017 — CI : GitHub Team, rulesets, chaîne d'approvisionnement

- **Statut** : Accepté
- **Date** : 2026-11-11
- **Décideur** : Victor Piamias

## Contexte

Sur GitHub Free, les rulesets ne s'appliquent qu'aux dépôts publics. Audit : actions épinglées sur des tags modifiables, CVE dans les dépendances.

## Décision

- Organisation `phardev` sur **GitHub Team** (4 $/utilisateur/mois).
- Rulesets sur `main` et `dev` : PR obligatoire, checks CI requis, pas de push direct.
- Environnements protégés `staging` et `prod` avec approbation de Victor.
- Actions épinglées par SHA complet.
- Renovate (dépendances + mises à jour du kit), gitleaks, osv-scanner, Semgrep.
- **CI de PR** (composition de référence) : lint, typecheck, tests d'intégration / smoke selon preset, **knip** (code mort et dépendances inutilisées — BE-11, A06-2021-03), check kit.lock, calcul du niveau de risque (ADR-0019). Détail Lot 7.
- `CODEOWNERS` pour les chemins 🔴 (ADR-0019).
- Les agents ont **une identité GitHub distincte** de Victor (compte bot ou GitHub App) pour qu'il puisse approuver leurs PR.

## Conséquences

- Coût : 4 $/mois (+ 4 $ si compte bot).

## Alternatives rejetées

—

## Références

F-19, BE-22, BE-28, F-04, F-20, BE-05, BE-15, BE-11, A06-2021-01, A06-2021-03, A08-2021-01. Harvest `docs/harvest/2026-11.md`.

## Historique

- **2026-11-11** — harvest 2026-11 : knip explicitement dans la composition de la CI de PR (BE-11, A06-2021-03).
