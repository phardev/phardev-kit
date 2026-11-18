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
- Checks requis : `quality`, `integration`, `e2e-smoke`, **`visual`**, `security`, `kit-guards`, `budgets-size`, `pagination-lint`, `guardrails`, `risk`, **`revue-ok`**

`revue-ok` échoue si `captures-diff` (ou check `visual` en failure) sans label `revue-ok` posé par un login autorisé (`REVUE_OK_LOGINS`, défaut `Piamias-Victor`).

## Labels

`risque-🟢` / `risque-🟡` / `risque-🔴`, `revue-ok`, `captures-diff`, `dependencies`, `kit-update`.

## Environnement `prod`

Créé pour le workflow Release ; ajouter Victor comme approbateur dans Settings → Environments (l’API ne pose pas toujours les reviewers selon le plan org).
