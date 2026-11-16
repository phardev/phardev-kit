import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

/**
 * Smoke: file-level TEMPLATE clone is reachable as app (KIT-0015).
 * DATABASE_URL is set by vitest-integration-setup.mjs in beforeAll.
 */
describe("db-test file clone", () => {
  /** @type {ReturnType<typeof postgres> | null} */
  let sql = null;

  beforeAll(() => {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL missing — integration setup failed");
    }
    sql = postgres(url, { max: 1 });
  });

  afterAll(async () => {
    if (sql) await sql.end({ timeout: 5 });
  });

  test("cloned database has kit schemas", async () => {
    if (!sql) throw new Error("sql client not initialized");
    const rows = await sql`
      SELECT nspname::text AS name
      FROM pg_namespace
      WHERE nspname IN ('app', 'ref', 'import', 'analytics', 'audit', 'auth')
      ORDER BY nspname
    `;
    expect(rows.map((r) => r.name)).toEqual([
      "analytics",
      "app",
      "audit",
      "auth",
      "import",
      "ref",
    ]);
  });

  test("clone timing was recorded", () => {
    const ms = Number(process.env.PHARDEV_TEST_CLONE_MS);
    expect(Number.isFinite(ms)).toBe(true);
    expect(ms).toBeGreaterThan(0);
    // Soft ceiling — TEMPLATE clone on tmpfs should stay well under 2s.
    expect(ms).toBeLessThan(2000);
  });
});
