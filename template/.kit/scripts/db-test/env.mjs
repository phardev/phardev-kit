/**
 * Disposable Postgres env for kit / generated projects (KIT-0015).
 * Paths resolve from process.cwd() (always run from repo / project root).
 */
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { POSTGRES_IMAGE } from "./postgres-image.mjs";

export { POSTGRES_IMAGE };

/** Lazy — always reflect cwd / PHARDEV_PROJECT_ROOT at call time. */
export function getProjectRoot() {
  return resolve(process.env.PHARDEV_PROJECT_ROOT || process.cwd());
}

/** @deprecated use getProjectRoot() */
export const projectRoot = getProjectRoot();

export function getComposeFile() {
  return join(getProjectRoot(), "docker-compose.db-test.yml");
}

/** @deprecated use getComposeFile() */
export const composeFile = getComposeFile();

export const DB_HOST = "127.0.0.1";
/** Kit self-test :54329 ; generated project :54330 (avoid local clashes). */
export function getDbPort() {
  if (process.env.PHARDEV_DB_TEST_PORT) return process.env.PHARDEV_DB_TEST_PORT;
  const root = getProjectRoot();
  if (existsSync(join(root, "template/packages/db/migrations"))) return "54329";
  return "54330";
}
/** @deprecated use getDbPort() */
export const DB_PORT = "54329";
export const DB_NAME = "phardev_kit_test";
export const MODEL_DB_NAME = "phardev_kit_model";
export const DB_SUPERUSER = "postgres";

export const LOGIN = {
  migrator: "kit_migrator",
  app: "kit_app",
  lecture: "kit_lecture",
  auth: "kit_auth",
  worker: "kit_worker",
  ingest: "kit_ingest",
};

const MIGRATION_FILES = [
  "0000_bootstrap.sql",
  "0001_auth_schema.sql",
  "0002_auth_tables.sql",
  "0003_auth_two_factor.sql",
  "0004_auth_rate_limit_lockout.sql",
  "0005_auth_session_2fa.sql",
  "0006_audit_log.sql",
  "0007_integrations_worker.sql",
  "0008_worker_audit_insert.sql",
];

/** @returns {string[]} */
export function migrationSqlPaths() {
  const root = getProjectRoot();
  const dirs = [
    join(root, "packages/db/migrations"),
    join(root, "template/packages/db/migrations"),
  ];
  const dir = dirs.find((d) => existsSync(d));
  if (!dir) {
    throw new Error("db-test: packages/db/migrations not found");
  }
  return MIGRATION_FILES.map((f) => join(dir, f));
}

/** Password for disposable DB (KIT-0012: never a fixed default in source). */
export function resolveTestPassword() {
  const existing = process.env.PHARDEV_DB_TEST_PASSWORD;
  if (existing !== undefined && existing !== "") return existing;
  const generated = randomBytes(24).toString("base64url");
  process.env.PHARDEV_DB_TEST_PASSWORD = generated;
  return generated;
}

/** @deprecated alias */
export function requireTestPassword() {
  return resolveTestPassword();
}

/**
 * @param {string} user
 * @param {string} [database]
 * @param {string} [password]
 */
export function connectionUrl(
  user,
  database = DB_NAME,
  password = resolveTestPassword(),
) {
  const enc = encodeURIComponent(password);
  return `postgres://${user}:${enc}@${DB_HOST}:${getDbPort()}/${database}`;
}
