import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";

export const E2E_PORT = Number(process.env.E2E_PORT || 3100);
export const E2E_ORIGIN = `http://127.0.0.1:${E2E_PORT}`;

const LOGIN = {
  migrator: "kit_migrator",
  app: "kit_app",
  lecture: "kit_lecture",
  auth: "kit_auth",
} as const;

function projectRoot() {
  return resolve(process.env.PHARDEV_PROJECT_ROOT || process.cwd());
}

function dbPort() {
  if (process.env.PHARDEV_DB_TEST_PORT) return process.env.PHARDEV_DB_TEST_PORT;
  if (existsSync(join(projectRoot(), "template/packages/db/migrations"))) {
    return "54329";
  }
  return "54330";
}

function resolveTestPassword() {
  const existing = process.env.PHARDEV_DB_TEST_PASSWORD;
  if (existing) return existing;
  const generated = randomBytes(24).toString("base64url");
  process.env.PHARDEV_DB_TEST_PASSWORD = generated;
  return generated;
}

export function connectionUrl(user: string, database = "phardev_kit_test") {
  const enc = encodeURIComponent(resolveTestPassword());
  return `postgres://${user}:${enc}@127.0.0.1:${dbPort()}/${database}`;
}

export function ensureE2eSecrets() {
  resolveTestPassword();
  if (!process.env.BETTER_AUTH_SECRET) {
    process.env.BETTER_AUTH_SECRET = randomBytes(32).toString("base64url");
  }
  if (!process.env.AUTH_FIELD_ENCRYPTION_KEY) {
    process.env.AUTH_FIELD_ENCRYPTION_KEY = randomBytes(32).toString("base64");
  }
  process.env.DATABASE_URL ??= connectionUrl(LOGIN.app);
  process.env.AUTH_DATABASE_URL ??= connectionUrl(LOGIN.auth);
  process.env.WEB_APP_URL = E2E_ORIGIN;
  process.env.BETTER_AUTH_URL = E2E_ORIGIN;
  process.env.BETTER_AUTH_TRUSTED_ORIGINS = E2E_ORIGIN;
  process.env.AUTH_COOKIE_SECURE = "0";
  process.env.WEB_COMFORT_REDIRECTS ??= "1";
  process.env.NODE_ENV ??= "production";
  return process.env;
}

export function e2eWebServerEnv() {
  ensureE2eSecrets();
  return { ...process.env } as Record<string, string>;
}

export { LOGIN };
