#!/usr/bin/env node
/**
 * Apply bootstrap SQL + LOGIN users on an already-running Postgres (:54329).
 * Used by db:test:up (after compose) and by CI (GHA postgres service).
 */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import postgres from "postgres";
import {
  LOGIN,
  auditLogSql,
  authRateLimitLockoutSql,
  authSchemaSql,
  authSession2faSql,
  authTablesSql,
  authTwoFactorSql,
  bootstrapSql,
  connectionUrl,
  resolveTestPassword,
} from "./db-test-env.mjs";

/** @param {string} value */
function quoteLiteral(value) {
  return `'${value.replaceAll("'", "''")}'`;
}

async function waitReady(maxAttempts = 60) {
  for (let i = 0; i < maxAttempts; i++) {
    const sql = postgres(connectionUrl("postgres"), {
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
  throw new Error("Postgres on :54329 not ready");
}

export async function bootstrapDisposableDb() {
  const password = resolveTestPassword();
  await waitReady();
  const sql = postgres(connectionUrl("postgres"), { max: 1 });
  try {
    // Trusted migration files from the kit template (not user input).
    await sql.unsafe(readFileSync(bootstrapSql, "utf8"));
    await sql.unsafe(readFileSync(authSchemaSql, "utf8"));
    await sql.unsafe(readFileSync(authTablesSql, "utf8"));
    await sql.unsafe(readFileSync(authTwoFactorSql, "utf8"));
    await sql.unsafe(readFileSync(authRateLimitLockoutSql, "utf8"));
    await sql.unsafe(readFileSync(authSession2faSql, "utf8"));
    await sql.unsafe(readFileSync(auditLogSql, "utf8"));

    const carrierByLogin = {
      kit_migrator: "migrator",
      kit_app: "app",
      kit_lecture: "lecture",
      kit_auth: "auth_svc",
    };
    const pwd = quoteLiteral(password);
    for (const [login, carrier] of Object.entries(carrierByLogin)) {
      // LOGIN users exist only on this disposable instance (never in template).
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
  } finally {
    await sql.end({ timeout: 5 });
  }
}

const entry = process.argv[1] ? pathToFileURL(process.argv[1]).href : "";
if (import.meta.url === entry) {
  bootstrapDisposableDb()
    .then(() => {
      console.log("db:test:bootstrap — roles and schemas ready");
    })
    .catch((err) => {
      console.error(err instanceof Error ? err.message : err);
      process.exit(1);
    });
}
