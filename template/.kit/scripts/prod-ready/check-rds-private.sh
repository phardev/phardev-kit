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

echo "== RDS : PubliclyAccessible =="
fail=0
vals=$(aws rds describe-db-instances --region "$REGION" \
  --query 'DBInstances[].[DBInstanceIdentifier,PubliclyAccessible]' --output text)
while read -r id pub; do
  [[ -z "${id:-}" ]] && continue
  if [[ "$pub" == "True" || "$pub" == "true" ]]; then
    echo "FAIL $id PubliclyAccessible=true"
    fail=1
  fi
done <<< "$vals"
if [[ "$fail" -eq 0 ]]; then echo "OK"; fi
exit "$fail"
