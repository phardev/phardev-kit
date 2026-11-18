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
- `CODEOWNERS` informatif pour les chemins 🔴 (ADR-0019) — **pas** de revue GitHub obligatoire.
- **Option B (2026-11)** : pas de compte bot ni d'approbation GitHub obligatoire. Preuve de relecture = check **`revue-ok`** (label `revue-ok` posé par un login autorisé, défaut Victor).

## Conséquences

- Coût : 4 $/mois (Team) ; pas de coût bot supplémentaire (option B).

## Alternatives rejetées

- Compte bot / GitHub App + revue obligatoire CODEOWNERS (option A) — rejeté : Victor seul, preuve via label `revue-ok`.

## Références

F-19, BE-22, BE-28, F-04, F-20, BE-05, BE-15, BE-11, A06-2021-01, A06-2021-03, A08-2021-01. Harvest `docs/harvest/2026-11.md`.

## Historique

- **2026-11-18** — Lot 7 : option B (`revue-ok` + logins configurables) ; workflows template CI / governance / nightly / release ; Renovate (deps + digests Actions + PR copier update) ; bootstrap ruleset (`visual` + `revue-ok` requis) ; branche par défaut `dev`. (demande Victor)
- **2026-11-11** — harvest 2026-11 : knip explicitement dans la composition de la CI de PR (BE-11, A06-2021-03).
