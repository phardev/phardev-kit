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

echo "== EC2 : IMDSv2 required =="
fail=0
ids=$(aws ec2 describe-instances --region "$REGION" \
  --query 'Reservations[].Instances[?State.Name==`running`].InstanceId' --output text)
for id in $ids; do
  [[ -z "$id" ]] && continue
  http=$(aws ec2 describe-instances --region "$REGION" --instance-ids "$id" \
    --query 'Reservations[0].Instances[0].MetadataOptions.HttpTokens' --output text)
  if [[ "$http" != "required" ]]; then
    echo "FAIL $id HttpTokens=$http (attendu required)"
    fail=1
  fi
done
if [[ "$fail" -eq 0 ]]; then echo "OK"; fi
exit "$fail"
