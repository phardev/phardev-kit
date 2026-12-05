# Kit-proposal 043 — Remonter l’override template `esbuild` à ≥ 0.28.1

- **Date** : 2026-12-05
- **Projet source** : kit (revue #129)
- **Statut** : proposée
- **Issue phardev-kit** : https://github.com/phardev/phardev-kit/issues/130

## Contexte

Le template pinne `esbuild` à **0.25.12** via `pnpm.overrides` (depuis `9474be1`, « lockfile sans findings connus »). Le repo kit résout déjà **0.28.2** sans cet override.

Ce pin n’est **pas** requis par une faille active sur 0.25.12 pour les GHSA npm actuelles (0.25.12 est hors plage de GHSA-g7r4-m6w7-qqqr ; GHSA-67mh-4wv8-2f99 est patchée dès 0.25.0). Il crée surtout un **écart kit / template** et fige une ligne 0.25.x alors que le correctif récent de GHSA-g7r4 est **0.28.1+**.

## Proposition

Dans `template/package.json.jinja` `pnpm.overrides` :

1. Monter `esbuild` à **au moins 0.28.1**, idéalement **0.28.2** (aligné kit).
2. Commentaire Jinja avec la / les références GHSA pertinentes.
3. Régénérer le lock projet généré (OSV generate vert).

## Contournement local en attendant

Override projet `esbuild: "0.28.2"` dans `package.json` + `pnpm install` (hors `.kit/`).

## Critère « structurel »

Oui — jour 1 de tout projet généré ; cohérence kit/template et OSV.
