# OSV et `.kit/ci/semgrep-requirements.txt`

## Contexte

Le job `security` scanne avec `osv-scanner --lockfile=pnpm-lock.yaml --recursive .`.
Le fichier `.kit/ci/semgrep-requirements.txt` (deps Python de Semgrep CLI) est donc
découvert. Sous `semgrep==1.186.0`, `mcp`, `opentelemetry-api` et `wcmatch`
sont des pins durs : un `pip-compile` pour les monter échoue en `ResolutionImpossible`.

## Décision

Exclusion **ciblée** via `.kit/ci/osv-scanner.toml` (`PackageOverrides` ignore pour
`mcp`, `opentelemetry-api` et `wcmatch` uniquement), avec raison :

> outil de CI (semgrep-requirements.txt), jamais livré

Le lockfile Node (`pnpm-lock.yaml`) reste soumis au scan sans exemption.
Pas de baisse de règle Semgrep / gitleaks ; pas de désactivation du scanner OSV.
