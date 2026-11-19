# Nuit, release, Renovate (Lot 7)

Branche par défaut du repo projet : **`dev`** (voir `bootstrap.md`) — `workflow_run` / `pull_request_target` lisent les workflows de cette base.

## Nightly (`.github/workflows/nightly.yml`)

- `full-suite` : `pnpm test` + budgets repo entier  
- `perf` : `PHARDEV_PERF_NIGHT=1` (marge + streak p95)  
- `e2e` : sharding `PW_SHARD=n/4`  
- **ZAP** / **Prowler** : jobs présents, message « en attente du Lot 8 », **pas** dans les checks requis du ruleset

## Release (`.github/workflows/release.yml`)

- `workflow_dispatch` (confirm=`release`) ou push `main`  
- Suite complète requise  
- Environnement GitHub **`prod`** (approbation Victor sur Team+ ; absent sur Free)  
- Étape **deploy** : message « en attente du Lot 8 », pas de déploiement réel  
- Garde : sur `workflow_dispatch`, **`github.actor` et `github.triggering_actor`** doivent tous deux être dans `REVUE_OK_LOGINS` (échec sinon — y compris en re-run)

## Renovate (`renovate.json`)

- Dépendances npm (pin)  
- Actions GitHub : `pinDigests: true`  
- Custom manager sur `.copier-answers.yml` `_commit` → PR **copier update** (`phardev/phardev-kit`)
