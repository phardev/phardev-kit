/**
 * Disposable Postgres env for kit / generated projects (KIT-0015).
 * Paths resolve from process.cwd() (always run from repo / project root).
 * Generated projects: port/container derived per project (#108 / kit-proposal 027).
 */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  DB_TEST_PORT_MAX,
  DB_TEST_PORT_MIN,
  deriveDbTestContainerName,
  deriveDbTestPort,
} from "./derive-identity.mjs";
import { listMigrationSqlFiles } from "./journal.mjs";
import { POSTGRES_IMAGE } from "./postgres-image.mjs";

export { POSTGRES_IMAGE };
export {
  DB_TEST_PORT_MAX,
  DB_TEST_PORT_MIN,
  deriveCiLocalLockDirName,
  deriveDbTestContainerName,
  deriveDbTestPort,
} from "./derive-identity.mjs";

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

/** True when running inside the kit repo (self-test harness). */
export function isKitSelfTestRoot(root = getProjectRoot()) {
  return existsSync(join(root, "template/packages/db/migrations"));
}

/**
 * Read projectName / dbTest.port from kit.config.ts (generated projects).
 * @param {string} [root]
 * @returns {{ projectName: string | null, port: number | null }}
 */
export function readKitConfigDbTest(root = getProjectRoot()) {
  const path = join(root, "kit.config.ts");
  if (!existsSync(path)) return { projectName: null, port: null };
  const src = readFileSync(path, "utf8");
  const nameMatch = src.match(/\bprojectName\s*:\s*["']([a-z][a-z0-9-]*)["']/);
  const portMatch = src.match(/\bdbTest\s*:\s*\{[\s\S]*?\bport\s*:\s*(\d+)/);
  return {
    projectName: nameMatch ? nameMatch[1] : null,
    port: portMatch ? Number(portMatch[1]) : null,
  };
}

/**
 * Resolve project slug for container / lock (kit repo → phardev-kit).
 * @param {string} [root]
 */
export function resolveProjectSlug(root = getProjectRoot()) {
  if (isKitSelfTestRoot(root)) return "phardev-kit";
  const { projectName } = readKitConfigDbTest(root);
  if (projectName) return projectName;
  const pkgPath = join(root, "package.json");
  if (existsSync(pkgPath)) {
    try {
      const name = JSON.parse(readFileSync(pkgPath, "utf8")).name;
      if (typeof name === "string" && /^[a-z][a-z0-9-]*$/.test(name)) {
        return name;
      }
    } catch {
      /* ignore */
    }
  }
  throw new Error(
    "db-test: cannot resolve project slug (kit.config.ts projectName or package.json name)",
  );
}

/**
 * Kit self-test :54329 ; generated project : kit.config dbTest.port or hash(slug).
 * Env `PHARDEV_DB_TEST_PORT` always wins.
 */
export function getDbPort() {
  if (process.env.PHARDEV_DB_TEST_PORT) return process.env.PHARDEV_DB_TEST_PORT;
  const root = getProjectRoot();
  if (isKitSelfTestRoot(root)) return "54329";
  const { projectName, port } = readKitConfigDbTest(root);
  if (
    port != null &&
    Number.isInteger(port) &&
    port >= DB_TEST_PORT_MIN &&
    port <= DB_TEST_PORT_MAX
  ) {
    return String(port);
  }
  const slug = projectName ?? resolveProjectSlug(root);
  return String(deriveDbTestPort(slug));
}

/** Docker Compose container_name for disposable db-test. */
export function getDbTestContainerName() {
  if (process.env.PHARDEV_DB_TEST_CONTAINER) {
    return process.env.PHARDEV_DB_TEST_CONTAINER;
  }
  const root = getProjectRoot();
  if (isKitSelfTestRoot(root)) return "phardev-kit-db-test";
  return deriveDbTestContainerName(resolveProjectSlug(root));
}

/** Env vars injected into `docker compose` for db:test:up / down. */
export function composeDbTestEnv() {
  return {
    ...process.env,
    POSTGRES_IMAGE,
    PHARDEV_DB_TEST_PASSWORD: resolveTestPassword(),
    PHARDEV_DB_TEST_PORT: getDbPort(),
    PHARDEV_DB_TEST_CONTAINER: getDbTestContainerName(),
  };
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

/** @returns {string} */
export function resolveMigrationsDir() {
  const root = getProjectRoot();
  const dirs = [
    join(root, "packages/db/migrations"),
    join(root, "template/packages/db/migrations"),
  ];
  const dir = dirs.find((d) => existsSync(d));
  if (!dir) throw new Error("db-test: packages/db/migrations not found");
  return dir;
}

/** All `*.sql` under migrations/, sorted (kit 0000–0008 + projet 0009+). */
export function migrationSqlPaths() {
  return listMigrationSqlFiles(resolveMigrationsDir());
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
