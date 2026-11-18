import { randomBytes } from "node:crypto";

/** Dedicated e2e port — never next dev (3000) or ad-hoc servers. */
export const E2E_PORT = 3100;
export const E2E_ORIGIN = `http://127.0.0.1:${E2E_PORT}`;

/** Always false — Playwright must not reuse Victor's running server. */
export const PLAYWRIGHT_REUSE_EXISTING_SERVER = false;

const LOGIN = {
  migrator: "kit_migrator",
  app: "kit_app",
  lecture: "kit_lecture",
  auth: "kit_auth",
  worker: "kit_worker",
  ingest: "kit_ingest",
} as const;

/** Generated-project disposable DB only (54330) — never kit :54329 or host Postgres. */
function e2eDbPort() {
  return process.env.PHARDEV_DB_TEST_PORT || "54330";
}

function resolveTestPassword() {
  const existing = process.env.PHARDEV_DB_TEST_PASSWORD;
  if (existing) return existing;
  const generated = randomBytes(24).toString("base64url");
  process.env.PHARDEV_DB_TEST_PASSWORD = generated;
  return generated;
}

/** Per-run e2e user password — never a repo literal (KIT-0012). */
export function resolveE2eUserPassword() {
  const existing = process.env.E2E_USER_PASSWORD;
  if (existing && existing.length >= 12) return existing;
  const generated = `${randomBytes(24).toString("base64url")}A1!`;
  process.env.E2E_USER_PASSWORD = generated;
  return generated;
}

export function connectionUrl(user: string, database = "phardev_kit_test") {
  const enc = encodeURIComponent(resolveTestPassword());
  return `postgres://${user}:${enc}@127.0.0.1:${e2eDbPort()}/${database}`;
}

export function ensureE2eSecrets() {
  resolveTestPassword();
  resolveE2eUserPassword();
  if (!process.env.BETTER_AUTH_SECRET) {
    process.env.BETTER_AUTH_SECRET = randomBytes(32).toString("base64url");
  }
  if (!process.env.AUTH_FIELD_ENCRYPTION_KEY) {
    process.env.AUTH_FIELD_ENCRYPTION_KEY = randomBytes(32).toString("base64");
  }
  process.env.PHARDEV_DB_TEST_PORT = e2eDbPort();
  process.env.DATABASE_URL = connectionUrl(LOGIN.app);
  process.env.AUTH_DATABASE_URL = connectionUrl(LOGIN.auth);
  process.env.WEB_APP_URL = E2E_ORIGIN;
  process.env.BETTER_AUTH_URL = E2E_ORIGIN;
  process.env.BETTER_AUTH_TRUSTED_ORIGINS = E2E_ORIGIN;
  process.env.AUTH_COOKIE_SECURE = "0";
  // No real HIBP calls in e2e (Lot 6 fail-open still needs network).
  process.env.HIBP_ENABLED ??= "0";
  process.env.WEB_COMFORT_REDIRECTS ??= "1";
  process.env.NODE_ENV ??= "production";
  return process.env;
}

export function e2eWebServerEnv() {
  ensureE2eSecrets();
  return { ...process.env } as Record<string, string>;
}

export { LOGIN };
