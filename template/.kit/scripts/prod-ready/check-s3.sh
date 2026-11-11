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

echo "== S3 : Block Public Access (compte) =="
# get-public-access-block au niveau compte
if ! aws s3control get-public-access-block --account-id "$(aws sts get-caller-identity --query Account --output text)" >/dev/null 2>&1; then
  echo "FAIL Block Public Access compte non configuré ou illisible"
  exit 1
fi
echo "OK (block présent — vérifier RestrictPublicBuckets manuellement si besoin)"
exit 0
