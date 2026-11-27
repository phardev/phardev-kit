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
import { assertPostgres17OrThrow } from "./postgres-version.mjs";

export { resolveMigrationsDir };
export {
  assertPostgres17OrThrow,
  formatPostgresVersionRequiredMessage,
  PostgresVersionError,
} from "./postgres-version.mjs";

/**
 * Kit bootstrap tags (0000–0008 + NNNN_kit_*) — never re-apply on a DB that
 * already has kit schema without hashes. Project tags like `0009_org_profiles`
 * / `0011_org_profiles` stay outside (no `_kit_` infix).
 */
const KIT_TAG_RE = /^(?:000[0-8]_|\d{4}_kit_)/;

export class MigrationBaselineError extends Error {
  /** @param {string} message */
  constructor(message) {
    super(message);
    this.name = "MigrationBaselineError";
    this.code = "MIGRATION_BASELINE_REQUIRED";
  }
}

/**
 * @param {string} tag
 */
export function isKitMigrationTag(tag) {
  return KIT_TAG_RE.test(tag);
}

/**
 * @param {string} body
 */
export function hashMigrationBody(body) {
  return createHash("sha256").update(body).digest("hex");
}

/**
 * True when kit schema objects are already present (e.g. applied hors journal).
 * @param {import("postgres").Sql} sql
 */
export async function kitSchemaPresent(sql) {
  const rows = await sql`
    SELECT to_regclass('auth.organization') IS NOT NULL AS present
  `;
  return Boolean(rows[0]?.present);
}

/**
 * @param {import("postgres").Sql} sql
 * @returns {Promise<Set<string>>}
 */
async function loadAppliedHashes(sql) {
  const exists = await sql`
    SELECT to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS ok
  `;
  if (!exists[0]?.ok) return new Set();
  const rows = await sql`SELECT hash FROM drizzle.__drizzle_migrations`;
  return new Set(rows.map((r) => String(r.hash)));
}

/**
 * Refuse if kit SQL would re-run on a DB that already has kit tables but no hashes.
 * @param {import("postgres").Sql} sql
 * @param {{ entries: { tag: string }[] }} journal
 * @param {string} migrationsDir
 */
export async function assertKitBaselineOrThrow(sql, journal, migrationsDir) {
  const applied = await loadAppliedHashes(sql);
  /** @type {string[]} */
  const pendingKit = [];
  let appliedKitCount = 0;
  for (const entry of journal.entries) {
    if (!isKitMigrationTag(entry.tag)) continue;
    const path = join(migrationsDir, `${entry.tag}.sql`);
    const body = readFileSync(path, "utf8");
    const hash = hashMigrationBody(body);
    if (applied.has(hash)) {
      appliedKitCount += 1;
      continue;
    }
    pendingKit.push(entry.tag);
  }
  if (pendingKit.length === 0) return;
  if (!(await kitSchemaPresent(sql))) return;
  // Forward kit migrations (e.g. 0010_kit_*) apply when some kit hashes exist.
  // Refuse only when schema is present but zero kit hashes were recorded.
  if (appliedKitCount > 0) return;

  throw new MigrationBaselineError(
    [
      "db:migrate — refus : le schéma kit est déjà présent, mais les migrations kit",
      `(${pendingKit.join(", ")}) n'ont pas de hash dans drizzle.__drizzle_migrations.`,
      "Aucune migration n'a été appliquée.",
      "Mise à niveau : baseline les hash kit 0000–0008 + NNNN_kit_* (INSERT dans __drizzle_migrations sans rejouer)",
      "ou recrée le disposable (db:test:down / up) — voir CHANGELOG [Unreleased]",
      "§ Migration projets existants.",
    ].join(" "),
  );
}

/**
 * @param {import("postgres").Sql} sql
 */
async function ensureDrizzleMigrationsTable(sql) {
  const exists = await sql`
    SELECT to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS ok
  `;
  if (!exists[0]?.ok) {
    await sql.unsafe(`CREATE SCHEMA IF NOT EXISTS drizzle`);
    await sql.unsafe(`
CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (
  id SERIAL PRIMARY KEY,
  hash text NOT NULL,
  created_at bigint
)`);
  }
  // Superuser bootstrap: grant migrator so LOGIN kit_migrator can apply later.
  await sql.unsafe(`
DO $g$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = current_user AND rolsuper)
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'migrator')
     AND to_regclass('drizzle.__drizzle_migrations') IS NOT NULL THEN
    EXECUTE 'GRANT USAGE ON SCHEMA drizzle TO migrator';
    EXECUTE 'GRANT SELECT, INSERT, DELETE ON TABLE drizzle.__drizzle_migrations TO migrator';
    EXECUTE 'GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA drizzle TO migrator';
  END IF;
END
$g$;
`);
}

/**
 * @param {import("postgres").Sql} sql
 * @param {string} [migrationsDir]
 */
export async function applyJournalMigrations(sql, migrationsDir = resolveMigrationsDir()) {
  await assertPostgres17OrThrow(sql);
  const journal = syncJournalFromSqlFiles(migrationsDir);
  await ensureDrizzleMigrationsTable(sql);
  await assertKitBaselineOrThrow(sql, journal, migrationsDir);

  for (const entry of journal.entries) {
    const path = join(migrationsDir, `${entry.tag}.sql`);
    const body = readFileSync(path, "utf8");
    const hash = hashMigrationBody(body);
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
