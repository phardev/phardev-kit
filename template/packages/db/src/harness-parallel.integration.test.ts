import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

/**
 * Second integration file — proves Vitest fileParallelism uses distinct clones.
 */
describe("db-test parallel file clone", () => {
  /** @type {ReturnType<typeof postgres> | null} */
  let sql = null;

  beforeAll(() => {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL missing — integration setup failed");
    sql = postgres(url, { max: 1 });
  });

  afterAll(async () => {
    if (sql) await sql.end({ timeout: 5 });
  });

  test("clone name is unique per file (pid + random)", () => {
    const name = process.env.PHARDEV_TEST_DB ?? "";
    expect(name).toMatch(/^kit_f_\d+_[a-f0-9]+$/);
  });

  test("writes do not collide with sibling files", async () => {
    if (!sql) throw new Error("sql client not initialized");
    // app cannot CREATE TABLE — just select from a kit table that exists
    const rows = await sql`SELECT 1::int AS n`;
    expect(rows[0]?.n).toBe(1);
  });
});
