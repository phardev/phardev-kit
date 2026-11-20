# OSV et `.kit/ci/semgrep-requirements.txt`

## Contexte

Le job `security` scanne avec `osv-scanner --lockfile=pnpm-lock.yaml --recursive .`.
Le fichier `.kit/ci/semgrep-requirements.txt` (deps Python de Semgrep CLI) est donc
découvert. Sous `semgrep==1.186.0`, `mcp==1.29.0` et `opentelemetry-api==1.37.0`
sont des pins durs : un `pip-compile` avec `mcp>=1.30.0` / `opentelemetry-api>=1.45.2`
échoue en `ResolutionImpossible`.

## Décision

Exclusion **ciblée** via `.kit/ci/osv-scanner.toml` (`PackageOverrides` ignore pour
`mcp` et `opentelemetry-api` uniquement), avec raison :

> outil de CI (semgrep-requirements.txt), jamais livré

Le lockfile Node (`pnpm-lock.yaml`) reste soumis au scan sans exemption.
Pas de baisse de règle Semgrep / gitleaks ; pas de désactivation du scanner OSV.
