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

- **2026-11-20** — Sans GitHub Actions payant : preuve de merge = rapport `pnpm ci:local` collé dans la PR (AGENTS-core / start-issue) ; Victor ne merge que si vert sur le dernier commit. (demande Victor)
- **2026-11-20** — Semgrep : `semgrep scan` sans `--no-suppress-errors` (flag `semgrep ci` uniquement — rejet CLI sinon) ; plantage toujours détecté via JSON absent/invalide. (demande Victor)
- **2026-11-20** — Semgrep : abandon de `semgrep-action` / semgrep-agent ; CLI via `pip --require-hashes` (version épinglée) ; règles `p/owasp-top-ten` chargées depuis le registre au scan (pas de copie dans le kit) ; plantage (exit hors 0/1 ou JSON résultats absent) → job security rouge ; le job `generate` du kit-self-test exécute le scan. (demande Victor)
- **2026-11-19** — Plan GitHub **gratuit** (organisation sans Team, repos privés) : pas de rulesets ni d'environnement protégé applicables. Le bootstrap détecte le plan, saute ces verrous, affiche clairement ce qui n'est pas appliqué, conserve la liste des checks requis, et se termine en succès (relançable). Automerge sans `--auto` natif : après CI (`workflow_run`), vérification API que **tous** les checks requis sont verts, PR 🟢 éligible et à jour, puis squash — sinon no-op. Discipline écrite : **Victor ne merge que si tous les checks sont verts** (`revue-ok` compris pour les 🔴) ; **les agents ne mergent jamais**. Release deploy : garde `REVUE_OK_LOGINS` sur `workflow_dispatch`. (demande Victor)
- **2026-11-18** — Revue PR #40 : modèle de menace option B — la CI (ruleset `integration_id` GitHub Actions, anti-usurpation des noms `risk` / `revue-ok` / `automerge`, auteur du label `revue-ok`, kit.lock sur les workflows) protège contre les **accidents et dérives d'agent**, pas contre un détenteur du token de Victor. Les agents utilisent son identité GitHub → règle AGENTS-core : un agent ne pose jamais `revue-ok`, ne merge jamais, n'arme jamais l'automerge (`gh pr merge` interdit). (demande Victor)
- **2026-11-18** — Lot 7 : option B (`revue-ok` + logins configurables) ; workflows template CI / governance / nightly / release ; Renovate (deps + digests Actions + PR copier update) ; bootstrap ruleset (`visual` + `revue-ok` requis) ; branche par défaut `dev`. (demande Victor)
- **2026-11-11** — harvest 2026-11 : knip explicitement dans la composition de la CI de PR (BE-11, A06-2021-03).
