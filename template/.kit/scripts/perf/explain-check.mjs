/**
 * Verify EXPLAIN plans for declared critical queries (KIT-0016).
 * Fails (PR + night) when a plan matches forbidden patterns (e.g. Seq Scan on large tables).
 *
 * Config via env PHARDEV_PERF_EXPLAIN_JSON:
 * [{"name":"list","sql":"SELECT …","forbid":["Seq Scan on big_table"]}]
 */
import postgres from "postgres";

/**
 * @param {string} planText
 * @param {string[]} forbid
 */
export function assertPlanShape(planText, forbid = []) {
  for (const needle of forbid) {
    if (planText.includes(needle)) {
      throw new Error(`EXPLAIN plan contains forbidden pattern: ${needle}`);
    }
  }
}

/**
 * @param {import("postgres").Sql} sql
 * @param {{ name: string, sql: string, forbid?: string[] }[]} queries
 */
export async function checkExplainPlans(sql, queries) {
  /** @type {{ name: string, ok: boolean, error?: string }[]} */
  const results = [];
  for (const q of queries) {
    try {
      const rows = await sql.unsafe(`EXPLAIN ${q.sql}`, [], { simple: true });
      const text = Array.isArray(rows)
        ? rows.map((r) => Object.values(r).join(" ")).join("\n")
        : String(rows);
      assertPlanShape(text, q.forbid ?? []);
      results.push({ name: q.name, ok: true });
    } catch (err) {
      results.push({
        name: q.name,
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
  const failed = results.filter((r) => !r.ok);
  if (failed.length > 0) {
    throw new Error(
      `EXPLAIN checks failed:\n${failed.map((f) => `- ${f.name}: ${f.error}`).join("\n")}`,
    );
  }
  return results;
}

const entry = process.argv[1] ?? "";
if (entry.endsWith("explain-check.mjs")) {
  const url = process.env.DATABASE_URL;
  const raw = process.env.PHARDEV_PERF_EXPLAIN_JSON ?? "[]";
  const queries = JSON.parse(raw);
  if (!url) {
    console.error("DATABASE_URL required");
    process.exit(1);
  }
  const sql = postgres(url, { max: 1 });
  try {
    await checkExplainPlans(sql, queries);
    console.log(`explain-check — ${queries.length} queries ok`);
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  } finally {
    await sql.end({ timeout: 5 });
  }
}
