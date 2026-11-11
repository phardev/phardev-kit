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

echo "== EC2 : SSH 0.0.0.0/0 =="
fail=0
# Security groups authorizing TCP 22 from 0.0.0.0/0
sgs=$(aws ec2 describe-security-groups --region "$REGION" \
  --filters Name=ip-permission.from-port,Values=22 Name=ip-permission.to-port,Values=22 \
  --query 'SecurityGroups[].GroupId' --output text 2>/dev/null || true)
for sg in $sgs; do
  [[ -z "$sg" ]] && continue
  open=$(aws ec2 describe-security-groups --region "$REGION" --group-ids "$sg" \
    --query "SecurityGroups[0].IpPermissions[?FromPort==\`22\`].IpRanges[?CidrIp=='0.0.0.0/0'].CidrIp" --output text)
  if [[ -n "$open" ]]; then
    echo "FAIL $sg autorise SSH depuis 0.0.0.0/0"
    fail=1
  fi
done
if [[ "$fail" -eq 0 ]]; then echo "OK"; fi
exit "$fail"
