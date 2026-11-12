#!/usr/bin/env bash
# KIT-0023 — lecture seule. Testé au Lot 8.
set -euo pipefail

REGION="${AWS_REGION:-eu-west-3}"
export AWS_PAGER=""

if ! command -v aws >/dev/null 2>&1; then
  echo "aws CLI manquant" >&2
  exit 2
fi

# Garde-fou : refuser si l'utilisateur force une action d'écriture via env
if [[ "${PROD_READY_ALLOW_WRITE:-}" == "1" ]]; then
  echo "PROD_READY_ALLOW_WRITE interdit — scripts lecture seule" >&2
  exit 2
fi

echo "== IAM : politique de mots de passe =="
# get-account-password-policy échoue si absente
if ! out=$(aws iam get-account-password-policy 2>/dev/null); then
  echo "FAIL aucune politique de mot de passe"
  exit 1
fi
min=$(echo "$out" | python3 -c "import sys,json; print(json.load(sys.stdin)['PasswordPolicy'].get('MinimumPasswordLength',0))" 2>/dev/null || echo 0)
if [[ "${min:-0}" -lt 14 ]]; then
  echo "FAIL MinimumPasswordLength=$min (< 14)"
  exit 1
fi
echo "OK min length=$min"
exit 0
