/**
 * Official migrate: sync Drizzle journal from *.sql, apply missing by hash.
 * Used by db:test bootstrap and `pnpm db:migrate` (KIT-007).
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";
import { resolveMigrationsDir } from "./env.mjs";
import { syncJournalFromSqlFiles } from "./journal.mjs";

export { resolveMigrationsDir };

/**
 * @param {import("postgres").Sql} sql
 * @param {string} [migrationsDir]
 */
export async function applyJournalMigrations(sql, migrationsDir = resolveMigrationsDir()) {
  const journal = syncJournalFromSqlFiles(migrationsDir);
  await sql.unsafe(`CREATE SCHEMA IF NOT EXISTS drizzle`);
  await sql.unsafe(`
CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (
  id SERIAL PRIMARY KEY,
  hash text NOT NULL,
  created_at bigint
)`);
  for (const entry of journal.entries) {
    const path = join(migrationsDir, `${entry.tag}.sql`);
    const body = readFileSync(path, "utf8");
    const hash = createHash("sha256").update(body).digest("hex");
    const rows = await sql`
      SELECT 1 AS ok FROM drizzle.__drizzle_migrations WHERE hash = ${hash} LIMIT 1
    `;
    if (rows.length > 0) continue;
    const runnable = body.replaceAll("--> statement-breakpoint", "");
    await sql.unsafe(runnable);
    await sql`
      INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
      VALUES (${hash}, ${entry.when})
    `;
  }
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("db:migrate — DATABASE_URL required");
    process.exit(1);
  }
  const sql = postgres(url, { max: 1 });
  try {
    await applyJournalMigrations(sql);
    console.log("db:migrate — ok");
  } finally {
    await sql.end({ timeout: 5 });
  }
}

if (process.argv[1]?.endsWith("migrate.mjs")) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
