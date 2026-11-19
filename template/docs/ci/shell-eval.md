# shell-eval — shellcheck + anti-eval

Job CI : `pnpm ci:shell-eval` → `.kit/scripts/ci/shell-eval.mjs` (PA-SEC-08).

## Ce qui est scanné

- Fichiers `*.sh` / `*.bash`
- Fichiers **sans** ces extensions dont la première ligne est un shebang shell :
  `sh`, `bash`, `dash`, `zsh` (`#!/bin/…` ou `#!/usr/bin/env …`)

Dossiers ignorés : `node_modules`, `.git`, `.next`, `dist`, `build`, `coverage`, `.turbo`, `.venv`.

## Seuil shellcheck

`-S warning` : les **warnings** (ex. SC2034) et les **errors** font échouer la CI.

Ne pas repasser à `-S error` (warnings non bloquants) sans justification dans AGENTS-core / ADR et mise à jour de cette fiche.

## Anti-eval

Interdit : `eval` sur une variable d'environnement (`eval "$CMD"`, `eval $FOO`, etc.). Les lignes commentées sont ignorées.

## Désactivation

Interdit de retirer le job, de baisser le seuil, ou d'exclure des scripts sans justification écrite (AGENTS-core § garde-fous). Toute exception → corps de PR + risque 🟡 minimum.
