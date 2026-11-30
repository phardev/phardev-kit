/**
 * Apply migrations + LOGIN roles on a target database (KIT-0015 / KIT-007).
 */
import postgres from "postgres";
import {
  DB_NAME,
  connectionUrl,
  getDbPort,
  resolveTestPassword,
} from "./env.mjs";
import { applyJournalMigrations } from "./migrate.mjs";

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
  throw new Error(`Postgres on :${getDbPort()} db=${database} not ready`);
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
  // Mirror carrier transaction_timeout onto kit_* login roles (#96 / N-03).
  // Carriers are SET ROLE targets; login GUCs apply at connect.
  await sql.unsafe(`
ALTER ROLE kit_app SET transaction_timeout = '28s';
ALTER ROLE kit_auth SET transaction_timeout = '28s';
ALTER ROLE kit_worker SET transaction_timeout = '298s';
`);
}

/**
 * Apply kit + project migrations via journal (same as `pnpm db:migrate`).
 * @param {string} database
 */
export async function applyMigrations(database) {
  await waitReady(database);
  const sql = postgres(connectionUrl("postgres", database), { max: 1 });
  try {
    await applyJournalMigrations(sql);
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
