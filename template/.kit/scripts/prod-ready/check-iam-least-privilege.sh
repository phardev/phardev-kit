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

echo "== IAM : Attached AdministratorAccess =="
fail=0
# Politiques attachées aux groupes
groups=$(aws iam list-groups --query 'Groups[].GroupName' --output text)
for g in $groups; do
  [[ -z "$g" ]] && continue
  pols=$(aws iam list-attached-group-policies --group-name "$g" --query 'AttachedPolicies[].PolicyName' --output text)
  if echo "$pols" | grep -q 'AdministratorAccess'; then
    echo "FAIL groupe $g a AdministratorAccess"
    fail=1
  fi
done
if [[ "$fail" -eq 0 ]]; then echo "OK"; fi
exit "$fail"
