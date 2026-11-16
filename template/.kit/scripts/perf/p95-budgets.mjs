/**
 * p95 latency budgets (KIT-0016).
 * - Deterministic checks (EXPLAIN, SQL count) always fail hard.
 * - p95 times: night only; warn on first exceedance, fail after N consecutive nights.
 *
 * Env:
 *   PHARDEV_PERF_NIGHT=1          — enable fail path for p95
 *   PHARDEV_PERF_P95_STREAK_FILE  — path storing consecutive exceedance count
 *   PHARDEV_PERF_P95_FAIL_AFTER   — default 2
 *   PHARDEV_PERF_P95_MARGIN       — multiplier on budget (default 1.2)
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";

/**
 * @param {number[]} samples ms
 * @param {number} budgetMs
 * @param {{ margin?: number, night?: boolean, streakFile?: string, failAfter?: number }} opts
 */
export function evaluateP95(samples, budgetMs, opts = {}) {
  const margin = opts.margin ?? Number(process.env.PHARDEV_PERF_P95_MARGIN ?? 1.2);
  const night =
    opts.night ?? process.env.PHARDEV_PERF_NIGHT === "1";
  const failAfter =
    opts.failAfter ?? Number(process.env.PHARDEV_PERF_P95_FAIL_AFTER ?? 2);
  const streakFile =
    opts.streakFile ?? process.env.PHARDEV_PERF_P95_STREAK_FILE ?? "";

  if (samples.length === 0) {
    return { ok: true, p95: 0, warning: "no samples" };
  }
  const sorted = [...samples].sort((a, b) => a - b);
  const idx = Math.min(
    sorted.length - 1,
    Math.ceil(0.95 * sorted.length) - 1,
  );
  const p95 = sorted[Math.max(0, idx)];
  const limit = budgetMs * margin;
  if (p95 <= limit) {
    if (streakFile && existsSync(streakFile)) {
      writeFileSync(streakFile, "0\n");
    }
    return { ok: true, p95, limit };
  }

  let streak = 1;
  if (streakFile) {
    const prev = existsSync(streakFile)
      ? Number(readFileSync(streakFile, "utf8").trim() || "0")
      : 0;
    streak = (Number.isFinite(prev) ? prev : 0) + 1;
    writeFileSync(streakFile, `${streak}\n`);
  }

  if (!night) {
    return {
      ok: true,
      p95,
      limit,
      warning: `p95 ${p95.toFixed(1)}ms > ${limit.toFixed(1)}ms (warn only off-night)`,
    };
  }
  if (streak < failAfter) {
    return {
      ok: true,
      p95,
      limit,
      warning: `p95 exceedance ${streak}/${failAfter} nights — warning`,
    };
  }
  return {
    ok: false,
    p95,
    limit,
    error: `p95 ${p95.toFixed(1)}ms > ${limit.toFixed(1)}ms for ${streak} nights`,
  };
}
