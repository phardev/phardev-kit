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

echo "== CloudTrail : trails multi-région =="
fail=0
trails=$(aws cloudtrail describe-trails --region "$REGION" --query 'trailList[?IsMultiRegionTrail==`true`].Name' --output text)
if [[ -z "$trails" ]]; then
  echo "FAIL aucun CloudTrail multi-région"
  fail=1
else
  echo "OK trails: $trails"
fi
exit "$fail"
