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

echo "== IAM : clés d'accès actives =="
users=$(aws iam list-users --query 'Users[].UserName' --output text)
fail=0
for u in $users; do
  [[ -z "$u" ]] && continue
  keys=$(aws iam list-access-keys --user-name "$u" --query 'AccessKeyMetadata[?Status==`Active`].AccessKeyId' --output text)
  if [[ -n "$keys" ]]; then
    echo "FAIL clés actives pour $u: $keys"
    fail=1
  fi
done
if [[ "$fail" -eq 0 ]]; then echo "OK aucune clé longue durée active"; fi
exit "$fail"
