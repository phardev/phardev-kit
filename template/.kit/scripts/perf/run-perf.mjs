#!/usr/bin/env node
/**
 * Perf harness entry (KIT-0016): seed meta + optional EXPLAIN + SQL-counter self-check.
 * p95 night streak is evaluated when PHARDEV_PERF_NIGHT=1.
 * k6 is documented separately (binary, staging).
 */
import { buildSeedSql } from "./seed-volume.mjs";
import { evaluateP95 } from "./p95-budgets.mjs";

const seed = buildSeedSql(
  process.env.PHARDEV_PERF_SEED
    ? JSON.parse(process.env.PHARDEV_PERF_SEED)
    : undefined,
);
console.log(
  `test:perf — seed plan pharmacies=${seed.meta.pharmacies} years=${seed.meta.years} labs=${seed.meta.labs}`,
);

// Placeholder samples until projects wire real action timings.
const samples = (process.env.PHARDEV_PERF_P95_SAMPLES ?? "")
  .split(",")
  .map((s) => Number(s.trim()))
  .filter((n) => Number.isFinite(n));
const budget = Number(process.env.PHARDEV_PERF_P95_BUDGET_MS ?? 200);
if (samples.length > 0) {
  const result = evaluateP95(samples, budget);
  if (result.warning) console.warn(`test:perf — ${result.warning}`);
  if (!result.ok) {
    console.error(`test:perf — ${result.error}`);
    process.exit(1);
  }
  console.log(`test:perf — p95=${result.p95?.toFixed(1)}ms limit=${result.limit?.toFixed(1)}ms`);
}

if (process.env.PHARDEV_PERF_EXPLAIN_JSON) {
  await import("./explain-check.mjs");
}

console.log(
  "test:perf — ok (wire action timings + EXPLAIN JSON in project; k6 on staging)",
);
