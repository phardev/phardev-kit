#!/usr/bin/env bash
# Install Semgrep CLI (pip --require-hashes) and scan with registry rules.
# Usage: run-semgrep.sh [project-root]
#
# - Version + deps: .kit/ci/semgrep-requirements.txt (hashes)
# - Rules: p/owasp-top-ten from Semgrep registry (never vendored — license)
# - Fail if rules download / engine crash / missing JSON results
# - Fail if findings (--error) — exit 1
# - Only exit 0 + results file = step success
set -euo pipefail

ROOT="${1:-.}"
REQS="${ROOT}/.kit/ci/semgrep-requirements.txt"
RESULTS="${SEMGREP_RESULTS_FILE:-${RUNNER_TEMP:-/tmp}/semgrep-results.json}"
CONFIG="${SEMGREP_CONFIG:-p/owasp-top-ten}"
VENV="${SEMGREP_VENV:-${RUNNER_TEMP:-/tmp}/phardev-semgrep-venv}"

if [[ ! -f "${REQS}" ]]; then
  echo "::error::semgrep requirements missing: ${REQS}"
  exit 1
fi

# Isolated venv — Homebrew / PEP 668 refuse pip system-wide (ci:local macOS).
python3 -m venv "${VENV}"
# shellcheck disable=SC1091
source "${VENV}/bin/activate"
python -m pip install --upgrade pip
python -m pip install --require-hashes -r "${REQS}"

rm -f "${RESULTS}"

set +e
# semgrep scan (pas `semgrep ci` — ce dernier suppose un compte Semgrep).
# --error: findings → exit 1 (doc CLI)
# --metrics=off: no phone-home in CI
# Plantage (crash moteur / config / règles) : pas de JSON valide → rouge via
# evaluateSemgrepRun (missing-results). Ne pas utiliser --no-suppress-errors :
# flag réservé à `semgrep ci`, rejeté par `semgrep scan` (unknown option).
semgrep scan \
  --config="${CONFIG}" \
  --error \
  --metrics=off \
  --json-output="${RESULTS}" \
  "${ROOT}"
semgrep_rc=$?
set -e

results_exists=0
if [[ -f "${RESULTS}" ]]; then
  results_exists=1
  # Must be parseable JSON — empty/partial write after crash → rouge
  if ! python3 -c "import json,sys; json.load(open(sys.argv[1]))" "${RESULTS}"; then
    echo "::error::semgrep results file is not valid JSON (${RESULTS})"
    exit 1
  fi
fi

SEMGREP_EXIT_CODE="${semgrep_rc}" SEMGREP_RESULTS_EXISTS="${results_exists}" \
  node "${ROOT}/.kit/scripts/ci/semgrep-outcome.mjs"
outcome_rc=$?

if [[ "${outcome_rc}" -ne 0 ]]; then
  if [[ "${results_exists}" -eq 0 ]]; then
    echo "::error::semgrep plantage — fichier résultats absent (règles / config / crash). Pas de faux vert."
  elif [[ "${semgrep_rc}" -ne 0 && "${semgrep_rc}" -ne 1 ]]; then
    echo "::error::semgrep plantage — exit ${semgrep_rc} (hors 0/1 documentés)."
  else
    echo "::error::semgrep findings (exit 1) — job security rouge."
  fi
  exit 1
fi

echo "semgrep OK (exit 0, results present)"
