import { randomBytes } from "node:crypto";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { POSTGRES_IMAGE } from "./postgres-image.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
export const repoRoot = resolve(__dirname, "..");
export const composeFile = resolve(repoRoot, "docker-compose.db-test.yml");
export const bootstrapSql = resolve(
  repoRoot,
  "template/packages/db/migrations/0000_bootstrap.sql",
);
export const authSchemaSql = resolve(
  repoRoot,
  "template/packages/db/migrations/0001_auth_schema.sql",
);
export const authTablesSql = resolve(
  repoRoot,
  "template/packages/db/migrations/0002_auth_tables.sql",
);
export const authTwoFactorSql = resolve(
  repoRoot,
  "template/packages/db/migrations/0003_auth_two_factor.sql",
);
export const authRateLimitLockoutSql = resolve(
  repoRoot,
  "template/packages/db/migrations/0004_auth_rate_limit_lockout.sql",
);
export const authSession2faSql = resolve(
  repoRoot,
  "template/packages/db/migrations/0005_auth_session_2fa.sql",
);
export const auditLogSql = resolve(
  repoRoot,
  "template/packages/db/migrations/0006_audit_log.sql",
);
export { POSTGRES_IMAGE };

export const DB_HOST = "127.0.0.1";
export const DB_PORT = "54329";
export const DB_NAME = "phardev_kit_test";
export const DB_SUPERUSER = "postgres";

/** Login role names created by db:test:up (members of NOLOGIN carriers). */
export const LOGIN = {
  migrator: "kit_migrator",
  app: "kit_app",
  lecture: "kit_lecture",
  auth: "kit_auth",
};

/**
 * Resolve disposable-test password (KIT-0012: never a fixed default in source).
 * - If PHARDEV_DB_TEST_PASSWORD is set (CI): use it.
 * - Else: generate a random password for this process only, assign to process.env
 *   so children inherit it. Never write to a file; never log the value.
 * @returns {string}
 */
export function resolveTestPassword() {
  const existing = process.env.PHARDEV_DB_TEST_PASSWORD;
  if (existing !== undefined && existing !== "") {
    return existing;
  }
  const generated = randomBytes(24).toString("base64url");
  process.env.PHARDEV_DB_TEST_PASSWORD = generated;
  return generated;
}

/**
 * @deprecated use resolveTestPassword — kept as alias for call sites
 * @returns {string}
 */
export function requireTestPassword() {
  return resolveTestPassword();
}

/**
 * @param {string} user
 * @param {string} [password]
 */
export function connectionUrl(user, password = resolveTestPassword()) {
  const enc = encodeURIComponent(password);
  return `postgres://${user}:${enc}@${DB_HOST}:${DB_PORT}/${DB_NAME}`;
}
