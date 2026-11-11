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

echo "== EBS : volumes non chiffrés =="
fail=0
vals=$(aws ec2 describe-volumes --region "$REGION" \
  --query 'Volumes[].[VolumeId,Encrypted]' --output text)
while read -r id enc; do
  [[ -z "${id:-}" ]] && continue
  if [[ "$enc" == "False" || "$enc" == "false" ]]; then
    echo "FAIL volume non chiffré: $id"
    fail=1
  fi
done <<< "$vals"
if [[ "$fail" -eq 0 ]]; then echo "OK"; fi
exit "$fail"
