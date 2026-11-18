/**
 * Apply migrations + LOGIN roles on a target database (KIT-0015).
 */
import { readFileSync } from "node:fs";
import postgres from "postgres";
import {
  DB_NAME,
  connectionUrl,
  migrationSqlPaths,
  resolveTestPassword,
} from "./env.mjs";

/** @param {string} value */
function quoteLiteral(value) {
  return `'${value.replaceAll("'", "''")}'`;
}

/**
 * @param {string} database
 * @param {number} [maxAttempts]
 */
export async function waitReady(database, maxAttempts = 60) {
  for (let i = 0; i < maxAttempts; i++) {
    const sql = postgres(connectionUrl("postgres", database), {
      max: 1,
      connect_timeout: 2,
      idle_timeout: 1,
    });
    try {
      await sql`select 1`;
      await sql.end({ timeout: 1 });
      return;
    } catch {
      await sql.end({ timeout: 1 }).catch(() => {});
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  throw new Error(`Postgres on :54329 db=${database} not ready`);
}

/**
 * @param {import("postgres").Sql} sql
 */
async function ensureLoginRoles(sql) {
  const password = resolveTestPassword();
  const pwd = quoteLiteral(password);
  const carrierByLogin = {
    kit_migrator: "migrator",
    kit_app: "app",
    kit_lecture: "lecture",
    kit_auth: "auth_svc",
    kit_worker: "worker",
    kit_ingest: "ingest",
  };
  for (const [login, carrier] of Object.entries(carrierByLogin)) {
    await sql.unsafe(`
DO $do$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${login}') THEN
    EXECUTE format('CREATE ROLE %I LOGIN PASSWORD %L', '${login}', ${pwd});
  ELSE
    EXECUTE format('ALTER ROLE %I WITH LOGIN PASSWORD %L', '${login}', ${pwd});
  END IF;
END
$do$;
GRANT ${carrier} TO ${login};
`);
  }
}

/**
 * Apply kit migrations to `database` (trusted SQL from template).
 * @param {string} database
 */
export async function applyMigrations(database) {
  await waitReady(database);
  const sql = postgres(connectionUrl("postgres", database), { max: 1 });
  try {
    for (const path of migrationSqlPaths()) {
      await sql.unsafe(readFileSync(path, "utf8"));
    }
    await ensureLoginRoles(sql);
  } finally {
    await sql.end({ timeout: 5 });
  }
}

/** Bootstrap maintenance DB (roles + schemas) for db:test:up. */
export async function bootstrapDisposableDb() {
  resolveTestPassword();
  await applyMigrations(DB_NAME);
}
