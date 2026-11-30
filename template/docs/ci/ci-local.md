# `pnpm ci:local` — gate PR locale

Victor ne paie pas GitHub Actions : la preuve de merge est un rapport **`pnpm ci:local`** collé dans la PR.

## Projet généré

```bash
pnpm ci:local
```

Enchaîne (séquentiel) : lint → lint:schema → typecheck → knip → budgets → guardrails → pagination → kit-guards → security (gitleaks + osv + semgrep + shell-eval) → tests unit des **packages et apps touchés** + intégration des **packages touchés** (≤ 2 workers, `db:test:up` / `down`) → risque. Apps : globs `apps/<name>/src/**/*.unit.test.ts` (#95).

Un seul `ci:local` à la fois **par projet** (verrou dérivé du slug — #108) ; deux repos distincts peuvent tourner en parallèle. La base jetable est aussi propre au projet (`<slug>-db-test`, port `kitConfig.dbTest.port` / `PHARDEV_DB_TEST_PORT`).

**Exclu :** suite complète, build Next, e2e.

Écrit `ci-local-report.md` (SHA, OK/KO, risque, durée) à coller dans la PR.

## Repo kit

```bash
pnpm ci:local
```

Lint + typecheck + check:kit-lock + tests des zones touchées. Génère **une** combinaison (`web`+`api`+`worker` / hosting phardev) puis lance `ci:local` projet **seulement** si la PR touche `template/`, `copier.yml` ou `scripts/`.

`CI_LOCAL_SKIP_GENERATE=1` pour sauter la génération.

## Règles

- Un seul agent à la fois (verrou sous `tmpdir`).
- Avant ouverture / mise à jour de PR : lancer et coller le rapport (AGENTS-core, start-issue).
- Victor ne merge que si le rapport est **vert** et porte sur le **dernier commit**.

## Env utiles

| Variable | Rôle |
|---|---|
| `CI_LOCAL_BASE` | Ref de base (défaut `origin/dev`) |
| `CI_LOCAL_REPORT` | Chemin du rapport |
| `CI_LOCAL_SKIP_LOCK` | Appel imbriqué kit → projet |
| `CI_LOCAL_SKIP_GENERATE` | Kit : pas de génération |
| `GUARDRAILS_PR_BODY` | Justifications garde-fous |
