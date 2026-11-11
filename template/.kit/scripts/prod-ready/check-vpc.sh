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

echo "== VPC : Flow Logs =="
fail=0
vpcs=$(aws ec2 describe-vpcs --region "$REGION" --query 'Vpcs[].VpcId' --output text)
for v in $vpcs; do
  [[ -z "$v" ]] && continue
  n=$(aws ec2 describe-flow-logs --region "$REGION" \
    --filter "Name=resource-id,Values=$v" --query 'length(FlowLogs)' --output text)
  if [[ "$n" == "0" ]]; then
    echo "FAIL aucun Flow Log pour $v"
    fail=1
  fi
done
if [[ "$fail" -eq 0 ]]; then echo "OK"; fi
exit "$fail"
