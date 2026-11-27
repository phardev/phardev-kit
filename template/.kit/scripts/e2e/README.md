# E2E helpers (KIT-0015)

Playwright harness lives under `e2e/` at the project root (compiled by Playwright):

- `e2e/helpers/seed-role.ts` — seed user/org in DB, then **sign-in via auth HTTP API** (never the login UI); writes `storageState` per role
- `e2e/helpers/env.ts` — disposable secrets + `AUTH_COOKIE_SECURE=0` for localhost HTTP
- `playwright.config.ts` — `webServer`: `next build && next start`; smoke via `--grep @smoke`; PR via `test:e2e:smoke:pr` (`--only-changed`); night sharding via `PW_SHARD=1/4`
- `resolve-enabled.mjs` / `run-if-enabled.mjs` — `kitConfig.e2e.enabled` (défaut `false`) ; `false` → exit 0 explicite sans Playwright (#83)

See ADR-0015 / ADR-0021 (axe + viewports in `e2e/smoke/`).
