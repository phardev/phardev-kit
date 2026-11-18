/**
 * CREATE DATABASE … TEMPLATE per integration test file (KIT-0015).
 * Not BEGIN/ROLLBACK — audit / withTenant need real commits.
 */
import { randomBytes } from "node:crypto";
import { adminSql } from "./admin.mjs";
import { LOGIN, MODEL_DB_NAME, connectionUrl, resolveTestPassword } from "./env.mjs";

/** @param {string} ident */
function quoteIdent(ident) {
  if (!/^[a-z_][a-z0-9_]*$/i.test(ident)) {
    throw new Error(`invalid database name: ${ident}`);
  }
  return `"${ident}"`;
}

/**
 * @typedef {{ name: string, cloneMs: number }} FileDatabase
 */

/**
 * Clone model DB. Returns name + clone duration (ms).
 * @param {string} [prefix]
 * @returns {Promise<FileDatabase>}
 */
export async function cloneFileDatabase(prefix = "kit_f") {
  resolveTestPassword();
  // pid + random: unique across Vitest workers / node:test processes
  const name = `${prefix}_${process.pid}_${randomBytes(3).toString("hex")}`;
  if (!/^[a-z_][a-z0-9_]*$/i.test(name)) {
    throw new Error(`invalid generated db name: ${name}`);
  }

  const t0 = performance.now();
  // Advisory lock: TEMPLATE clone serializes in Postgres; avoid stampedes under concurrency.
  await adminSql(`
SELECT pg_advisory_lock(hashtext('phardev_kit_file_clone'));
SELECT pg_terminate_backend(pid)
FROM pg_stat_activity
WHERE datname = '${MODEL_DB_NAME}'
  AND pid <> pg_backend_pid();
CREATE DATABASE ${quoteIdent(name)} TEMPLATE ${quoteIdent(MODEL_DB_NAME)};
SELECT pg_advisory_unlock(hashtext('phardev_kit_file_clone'));
`);
  const cloneMs = performance.now() - t0;
  return { name, cloneMs };
}

/**
 * @param {string} name
 */
export async function dropFileDatabase(name) {
  if (!/^[a-z_][a-z0-9_]*$/i.test(name)) {
    throw new Error(`invalid database name: ${name}`);
  }
  await adminSql(`
SELECT pg_terminate_backend(pid)
FROM pg_stat_activity
WHERE datname = '${name}'
  AND pid <> pg_backend_pid();
DROP DATABASE IF EXISTS ${quoteIdent(name)};
`);
}

/**
 * Connection URL for a LOGIN role against a cloned file DB.
 * @param {keyof typeof LOGIN | "postgres"} user
 * @param {string} database
 */
export function fileDbUrl(user, database) {
  const login = user === "postgres" ? "postgres" : LOGIN[user];
  return connectionUrl(login, database);
}
