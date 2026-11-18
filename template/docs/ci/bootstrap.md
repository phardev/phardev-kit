# Bootstrap repo GitHub (Lot 7 — E)

Script (Victor uniquement) :

```bash
node .kit/scripts/ci/github-repo-bootstrap.mjs owner/mon-projet
```

## Branche par défaut = `dev`

Le script force **`dev`** comme branche par défaut du dépôt.

Pourquoi : `pull_request_target` et `workflow_run` exécutent la **définition de workflow** présente sur la branche de base / par défaut (pas le HEAD de la PR). Si `main` restait la défaut sans les workflows Lot 7, la gouvernance et le ré-armement automerge après CI ne tourneraient pas.

Après bootstrap : pousser `dev` en premier, ouvrir les PR vers `dev`, merger `dev` → `main` via le workflow Release.

## Rulesets (`dev` + `main`)

- PR obligatoire, pas de force-push / suppression de branche  
- Branche à jour (`strict_required_status_checks_policy`)  
- Checks requis **épinglés sur l'intégration GitHub Actions** (`integration_id: 15368`) : `quality`, `integration`, `e2e-smoke`, **`visual`**, `security`, `kit-guards`, `budgets-size`, `pagination-lint`, `guardrails`, `risk`, **`revue-ok`**
- Anti-usurpation : hors `governance.yml`, un workflow ne peut pas déclarer les jobs / `name:` `risk`, `revue-ok`, `automerge` (détecté en kit-guards + governance via API)

`revue-ok` échoue si `captures-diff` (ou check `visual` en failure) sans label `revue-ok` posé par un login autorisé (`REVUE_OK_LOGINS`, défaut `Piamias-Victor`).

## Labels

`risque-🟢` / `risque-🟡` / `risque-🔴`, `revue-ok`, `captures-diff`, `dependencies`, `kit-update`.

## Environnement `prod`

Créé avec **reviewers obligatoires** = logins de `REVUE_OK_LOGINS` (résolus via l'API users). Si aucun reviewer n'est résolu, le bootstrap **échoue** — jamais d'environnement `prod` sans approbateur.
