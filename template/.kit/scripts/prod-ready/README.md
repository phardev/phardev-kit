# Scripts prod-ready (KIT-0023)

Vérifications AWS **en lecture seule** (aws cli : `describe` / `get` / `list` / `get-bucket-*`).

- Aucune création, modification, suppression.
- Testés au **Lot 8** (compte sandbox).
- Prérequis : `aws` CLI configuré ; variables optionnelles `AWS_PROFILE`, `AWS_REGION` (défaut `eu-west-3`).

Usage :

```bash
bash .kit/scripts/prod-ready/check-iam-mfa.sh
```

Exit code 0 = OK, 1 = échec de conformité, 2 = prérequis manquant (aws / credentials).
