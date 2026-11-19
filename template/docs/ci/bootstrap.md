# Bootstrap repo GitHub (Lot 7 — E)

Script (Victor uniquement) :

```bash
node .kit/scripts/ci/github-repo-bootstrap.mjs owner/mon-projet
```

Relançable sans risque (idempotent) : labels / rulesets / env sont créés ou mis à jour.

## Plan GitHub

Le script détecte le plan org + la visibilité du repo.

| Plan / visibilité | Rulesets `dev`+`main` | Environnement `prod` protégé |
| --- | --- | --- |
| **Free + privé** | **non** (SKIP explicite + raison) | **non** |
| Free + public | oui | non |
| Team / Business / Enterprise | oui | oui (reviewers `REVUE_OK_LOGINS`) |

Sur Free privé : le script se termine en **succès**, affiche ce qui n'est pas appliqué et **conserve** la liste des checks requis pour le jour où le plan passe en Team+.

Sans rulesets, la discipline merge est écrite (ADR-0017 / AGENTS-core 13ter) : Victor ne merge que si tous les checks sont verts ; les agents ne mergent jamais. L'automerge 🟢 vérifie les checks via l'API puis squash (pas de `--auto` natif).

## Branche par défaut = `dev`

Le script force **`dev`** comme branche par défaut du dépôt.

Pourquoi : `pull_request_target` et `workflow_run` exécutent la **définition de workflow** présente sur la branche de base / par défaut (pas le HEAD de la PR). Si `main` restait la défaut sans les workflows Lot 7, la gouvernance et l'automerge après CI ne tourneraient pas.

Après bootstrap : pousser `dev` en premier, ouvrir les PR vers `dev`, merger `dev` → `main` via le workflow Release.

## Rulesets (`dev` + `main`) — Team+

- PR obligatoire, pas de force-push / suppression de branche  
- Branche à jour (`strict_required_status_checks_policy`)  
- Checks requis **épinglés sur l'intégration GitHub Actions** (`integration_id: 15368`) : `quality`, `integration`, `e2e-smoke`, `security`, `kit-guards`, `budgets-size`, `pagination-lint`, `guardrails`, `risk`, **`revue-ok`**
- Anti-usurpation : hors `governance.yml`, un workflow ne peut pas déclarer les jobs / `name:` `risk`, `revue-ok`, `automerge` (détecté en kit-guards + governance via API)

`revue-ok` est requis pour les PR 🔴 **et** pour toute PR qui touche l'UI projet (`apps/*/app/**`, `apps/*/components/**`, `packages/ui/**` — y compris sous `src/`) : validation visuelle de Victor en local, pas de captures automatiques en CI projet. Les baselines / ui-lab restent dans le repo **kit** uniquement. Sans label `revue-ok` posé par un login autorisé (`REVUE_OK_LOGINS`, défaut `Piamias-Victor`), le check échoue.

## Labels

`risque-🟢` / `risque-🟡` / `risque-🔴`, `revue-ok`, `dependencies`, `kit-update`.

## Environnement `prod` — Team+

Créé avec **reviewers obligatoires** = logins de `REVUE_OK_LOGINS` (résolus via l'API users). Si aucun reviewer n'est résolu, le bootstrap **échoue** — jamais d'environnement `prod` protégé sans approbateur.

Sur Free : SKIP (pas d'environnement protégé). Le workflow Release garde quand même `REVUE_OK_LOGINS` sur `workflow_dispatch` pour l'étape deploy.
