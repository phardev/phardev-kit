/**
 * Parametric « volume réel » seed generator (KIT-0016).
 * Writes SQL to stdout or applies via DATABASE_URL when --apply.
 *
 * Usage:
 *   node .kit/scripts/perf/seed-volume.mjs [--apply]
 * Config: kit.config.ts → perf.seed (pharmacies × years × labs).
 */
import postgres from "postgres";

function loadSeedConfig() {
  const raw = process.env.PHARDEV_PERF_SEED;
  if (raw) return JSON.parse(raw);
  // Defaults from ADR-0016 example; projects override via env or kit.config.
  return { pharmacies: 300, years: 2, labs: 20 };
}

/**
 * Deterministic pseudo-UUID v7-ish for fixtures (not for prod keys).
 * @param {number} n
 */
function fakeId(n) {
  const hex = n.toString(16).padStart(12, "0");
  return `00000000-0000-7000-8000-${hex}`;
}

export function buildSeedSql(cfg = loadSeedConfig()) {
  const { pharmacies, years, labs } = cfg;
  /** @type {string[]} */
  const lines = ["BEGIN;"];
  for (let l = 1; l <= labs; l++) {
    lines.push(
      `INSERT INTO auth.organization (id, name, slug) VALUES ('${fakeId(l)}', 'Lab ${l}', 'lab-${l}') ON CONFLICT DO NOTHING;`,
    );
  }
  let n = 1000;
  for (let p = 1; p <= pharmacies; p++) {
    const org = fakeId(((p - 1) % labs) + 1);
    lines.push(
      `-- pharmacy ${p} org ${org} over ${years}y (placeholder rows for EXPLAIN / p95)`,
    );
    for (let y = 0; y < years; y++) {
      n += 1;
      lines.push(
        `SELECT '${fakeId(n)}'::uuid AS id, '${org}'::uuid AS org_id, ${p} AS pharmacy_n, ${y} AS year_offset;`,
      );
    }
  }
  lines.push("COMMIT;");
  return {
    sql: lines.join("\n"),
    meta: { pharmacies, years, labs, selectProbes: pharmacies * years },
  };
}

const entry = process.argv[1] ?? "";
if (entry.endsWith("seed-volume.mjs")) {
  const apply = process.argv.includes("--apply");
  const { sql, meta } = buildSeedSql();
  console.error(
    `seed-volume — pharmacies=${meta.pharmacies} years=${meta.years} labs=${meta.labs}`,
  );
  if (!apply) {
    process.stdout.write(sql + "\n");
    process.exit(0);
  }
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL required for --apply");
    process.exit(1);
  }
  const sqlClient = postgres(url, { max: 1 });
  try {
    await sqlClient.unsafe(sql);
    console.error("seed-volume — applied");
  } finally {
    await sqlClient.end({ timeout: 5 });
  }
}
