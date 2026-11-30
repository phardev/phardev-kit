# phardev-kit

Kit de méthode et de socle technique Phardev. Source de vérité versionnée (semver) ; chaque projet client est généré et mis à jour via [Copier](https://copier.readthedocs.io/) (ADR-0020).

Vocabulaire : [`CONTEXT.md`](./CONTEXT.md). Décisions : [`docs/adr/`](./docs/adr/). PRD : [`docs/prd/PRD-phardev-kit-v1.md`](./docs/prd/PRD-phardev-kit-v1.md).

**Versions** : tags git sur la branche `main` (`v0.1.0`, `v0.2.0`, `v0.3.0`, …). Toujours pointer un tag pour créer ou mettre à jour un projet.

## Créer un projet

Prérequis : Python 3 + Copier `9.19.1` (ou compatible), Node 24, pnpm `9.15.9`.

`hosting` n'a **pas** de défaut : passe-le toujours en `--data`.

### Exemple — hosting `client`, web seul

```bash
copier copy gh:phardev/phardev-kit ./mon-projet \
  --vcs-ref v0.3.0 \
  --defaults \
  --data "project_name=mon-projet" \
  --data "hosting=client" \
  --data 'apps=["web"]' \
  --data "domain=example.local" \
  --data "preset_site_public=false"

cd mon-projet
pnpm install
pnpm lint
pnpm typecheck
pnpm check-kit-lock
```

### Exemple — hosting `phardev`, web + api + worker

```bash
copier copy gh:phardev/phardev-kit ./mon-projet \
  --vcs-ref v0.3.0 \
  --defaults \
  --data "project_name=mon-projet" \
  --data "hosting=phardev" \
  --data 'apps=["web", "api", "worker"]' \
  --data "domain=example.local" \
  --data "preset_site_public=false"

cd mon-projet
pnpm install
pnpm lint
pnpm typecheck
pnpm check-kit-lock
```

Questions Copier :

| Question | Valeurs | Défaut |
|---|---|---|
| `project_name` | slug kebab-case | — (obligatoire) |
| `db_test_port` | int 54331–54999 | hash stable de `project_name` |
| `hosting` | `client` \| `phardev` | — (obligatoire) |
| `apps` | multi : `web`, `api`, `worker`, `mobile` | `["web"]` |
| `domain` | string | `example.local` |
| `preset_site_public` | bool (flag seulement en v1) | `false` |

## Mettre à jour un projet

Dans le dépôt du projet (qui contient `.copier-answers.yml`) :

```bash
copier update --vcs-ref v0.3.0
# ou vers une version plus récente, ex. :
# copier update --vcs-ref v0.4.0
```

- Les conflits de fusion 3 voies sont attendus sur les fichiers projet ; les résoudre dans une PR.
- Ne modifie **jamais** `.kit/` ni `.copier-answers.yml` à la main : ouvre une **kit-proposal**.
- Après update : `pnpm install && pnpm lint && pnpm typecheck && pnpm check-kit-lock`.

## Développement du kit

```bash
pnpm install
pnpm test
pnpm run check:kit-lock   # échoue si template/.kit/kit.lock n'est pas à jour
pnpm run build:kit-lock   # recalcule le lock
```

Branche de travail : `feature/*` → PR vers `dev`. Release : `dev` → `main`, puis tag `vX.Y.Z` sur `main` (humain).
