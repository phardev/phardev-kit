/**
 * applyJournalMigrations — hash skip, new project migration, kit baseline guard.
 */
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import postgres from "postgres";
import { adminSql } from "../../template/.kit/scripts/db-test/admin.mjs";
import {
  cloneFileDatabase,
  dropFileDatabase,
  fileDbUrl,
} from "../../template/.kit/scripts/db-test/clone.mjs";
import { resolveMigrationsDir } from "../../template/.kit/scripts/db-test/env.mjs";
import {
  applyJournalMigrations,
  hashMigrationBody,
  MigrationBaselineError,
} from "../../template/.kit/scripts/db-test/migrate.mjs";
import { syncLoginPasswords } from "../../template/.kit/scripts/db-test/sync-logins.mjs";
import { closeDbHelpers, resolveTestPassword } from "../helpers/db-test.mjs";

resolveTestPassword();

const KIT_TAGS = [
  "0000_bootstrap",
  "0001_auth_schema",
  "0002_auth_tables",
  "0003_auth_two_factor",
  "0004_auth_rate_limit_lockout",
  "0005_auth_session_2fa",
  "0006_audit_log",
  "0007_integrations_worker",
  "0008_worker_audit_insert",
  "0009_kit_roles_idempotent",
  "0010_kit_login_lockout_fingerprint",
  "0011_kit_transaction_timeout",
];

/**
 * Simulated project migrations dir: kit 0000–0011_kit_* + project 0012.
 * @returns {string}
 */
function stageSimulatedProjectMigrations() {
  const dir = mkdtempSync(join(tmpdir(), "kit-007-apply-"));
  const kitDir = resolveMigrationsDir();
  for (const tag of KIT_TAGS) {
    cpSync(join(kitDir, `${tag}.sql`), join(dir, `${tag}.sql`));
  }
  writeFileSync(
    join(dir, "0012_org_profiles.sql"),
    [
      "-- simulated project migration",
      "CREATE TABLE app.org_profiles (",
      "  org_id uuid PRIMARY KEY,",
      "  display_name text NOT NULL",
      ");",
      "",
    ].join("\n"),
    "utf8",
  );
  mkdirSync(join(dir, "meta"), { recursive: true });
  writeFileSync(
    join(dir, "meta/_journal.json"),
    JSON.stringify(
      {
        version: "7",
        dialect: "postgresql",
        entries: [
          {
            idx: 0,
            version: "7",
            when: 1795163148727,
            tag: "0012_org_profiles",
            breakpoints: true,
          },
        ],
      },
      null,
      2,
    ) + "\n",
    "utf8",
  );
  return dir;
}

/** @param {import("postgres").Sql} sql */
async function hashCount(sql) {
  const rows =
    await sql`SELECT count(*)::int AS n FROM drizzle.__drizzle_migrations`;
  return rows[0]?.n ?? 0;
}

/**
 * Docker/trust GRANT — model may predate migrator grants on drizzle.
 * Avoids TCP as postgres (password only set inside db:test:up child).
 * @param {string} database
 */
async function grantMigratorDrizzle(database) {
  await adminSql(
    `
GRANT USAGE ON SCHEMA drizzle TO migrator;
GRANT SELECT, INSERT, DELETE ON TABLE drizzle.__drizzle_migrations TO migrator;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA drizzle TO migrator;
`,
    database,
  );
}

/**
 * Migrator LOGIN (password synced via syncLoginPasswords).
 * @param {string} database
 */
async function migratorSql(database) {
  await grantMigratorDrizzle(database);
  const sql = postgres(fileDbUrl("migrator", database), { max: 1 });
  await sql.unsafe("SET ROLE migrator");
  return sql;
}

/** @type {string[]} */
const dbsToDrop = [];
/** @type {string | null} */
let migrationsDir = null;

before(async () => {
  await syncLoginPasswords();
  migrationsDir = stageSimulatedProjectMigrations();
});

after(async () => {
  for (const name of dbsToDrop.splice(0)) {
    await dropFileDatabase(name).catch(() => {});
  }
  if (migrationsDir) {
    rmSync(migrationsDir, { recursive: true, force: true });
    migrationsDir = null;
  }
  await closeDbHelpers();
});

test("simulated project: hash skip; new project migration applied; 2nd run no-op", async () => {
  assert.ok(migrationsDir);
  // Model clone = kit déjà appliqué (hash en base) — post-bootstrap.
  const handle = await cloneFileDatabase("kit_mig");
  dbsToDrop.push(handle.name);
  const sql = await migratorSql(handle.name);
  try {
    const kitHashesBefore = await hashCount(sql);
    assert.ok(
      kitHashesBefore >= 12,
      `model should have kit hashes (0000–0011_kit), got ${kitHashesBefore}`,
    );

    // Première passe officielle : applique 0012 projet, saute le kit par hash.
    await applyJournalMigrations(sql, migrationsDir);
    const afterProject = await hashCount(sql);
    assert.equal(afterProject, kitHashesBefore + 1);
    assert.equal(
      (await sql`SELECT to_regclass('app.org_profiles') IS NOT NULL AS ok`)[0]
        ?.ok,
      true,
      "0012_org_profiles should create app.org_profiles",
    );

    // Base = kit + 0012 déjà appliqués → commande officielle ne rejoue rien.
    await applyJournalMigrations(sql, migrationsDir);
    assert.equal(await hashCount(sql), afterProject);

    // Nouvelle migration projet → appliquée une fois ; 2e run no-op.
    writeFileSync(
      join(migrationsDir, "0013_project_flag.sql"),
      [
        "CREATE TABLE app.project_flag (",
        "  id uuid PRIMARY KEY,",
        "  label text NOT NULL",
        ");",
        "",
      ].join("\n"),
      "utf8",
    );
    await applyJournalMigrations(sql, migrationsDir);
    const afterNew = await hashCount(sql);
    assert.equal(afterNew, afterProject + 1);
    assert.equal(
      (await sql`SELECT to_regclass('app.project_flag') IS NOT NULL AS ok`)[0]
        ?.ok,
      true,
    );

    await applyJournalMigrations(sql, migrationsDir);
    assert.equal(await hashCount(sql), afterNew);
  } finally {
    await sql.end({ timeout: 5 });
  }
});

test("schéma kit présent sans hash → refus, aucune migration appliquée", async () => {
  assert.ok(migrationsDir);
  const handle = await cloneFileDatabase("kit_base");
  dbsToDrop.push(handle.name);
  const sql = await migratorSql(handle.name);
  try {
    assert.equal(
      (await sql`SELECT to_regclass('auth.organization') IS NOT NULL AS ok`)[0]
        ?.ok,
      true,
    );
    await sql`DELETE FROM drizzle.__drizzle_migrations`;
    assert.equal(await hashCount(sql), 0);

    const leakTag = `0011_should_not_apply_${randomBytes(2).toString("hex")}`;
    writeFileSync(
      join(migrationsDir, `${leakTag}.sql`),
      "CREATE TABLE app.project_flag_v2 (id uuid PRIMARY KEY);\n",
      "utf8",
    );

    await assert.rejects(
      () => applyJournalMigrations(sql, migrationsDir),
      (err) => {
        assert.ok(err instanceof MigrationBaselineError);
        assert.equal(err.code, "MIGRATION_BASELINE_REQUIRED");
        assert.match(String(err.message), /CHANGELOG/);
        assert.match(String(err.message), /baseline|__drizzle_migrations/i);
        return true;
      },
    );

    assert.equal(await hashCount(sql), 0);
    assert.equal(
      (await sql`SELECT to_regclass('app.project_flag_v2') IS NOT NULL AS ok`)[0]
        ?.ok,
      false,
    );

    const body = readFileSync(join(migrationsDir, "0000_bootstrap.sql"), "utf8");
    assert.equal(
      hashMigrationBody(body),
      createHash("sha256").update(body).digest("hex"),
    );
  } finally {
    await sql.end({ timeout: 5 });
  }
});
