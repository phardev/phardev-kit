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

echo "== RDS : rétention sauvegardes ≥ 14 =="
fail=0
vals=$(aws rds describe-db-instances --region "$REGION" \
  --query 'DBInstances[].[DBInstanceIdentifier,BackupRetentionPeriod]' --output text)
while read -r id days; do
  [[ -z "${id:-}" ]] && continue
  if [[ "${days:-0}" -lt 14 ]]; then
    echo "FAIL $id BackupRetentionPeriod=$days (< 14)"
    fail=1
  fi
done <<< "$vals"
if [[ "$fail" -eq 0 ]]; then echo "OK"; fi
exit "$fail"
