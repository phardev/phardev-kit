/**
 * Superuser DDL against disposable Postgres.
 * Prefer docker exec (socket trust) so up/test need not share the password;
 * TCP fallback when compose is unavailable (rare CI shapes).
 */
import { spawnSync } from "node:child_process";
import postgres from "postgres";
import {
  DB_SUPERUSER,
  composeDbTestEnv,
  connectionUrl,
  getComposeFile,
  getProjectRoot,
  resolveTestPassword,
} from "./env.mjs";

export function dockerDbRunning() {
  const result = spawnSync(
    "docker",
    ["compose", "-f", getComposeFile(), "ps", "-q", "db-test"],
    {
      cwd: getProjectRoot(),
      encoding: "utf8",
      env: composeDbTestEnv(),
    },
  );
  return result.status === 0 && Boolean(result.stdout?.trim());
}

/** @param {string} database @param {string} sqlText */
function psqlDocker(database, sqlText) {
  const result = spawnSync(
    "docker",
    [
      "compose", "-f", getComposeFile(), "exec", "-T", "db-test",
      "psql", "-v", "ON_ERROR_STOP=1", "-q",
      "-U", DB_SUPERUSER, "-d", database, "-t", "-A",
    ],
    {
      cwd: getProjectRoot(),
      encoding: "utf8",
      input: sqlText,
      env: composeDbTestEnv(),
    },
  );
  if (result.status !== 0) {
    throw new Error((result.stderr || result.stdout || "psql failed").trim());
  }
  return (result.stdout || "").trim();
}

/** @param {string} database @param {string} sqlText */
async function tcpUnsafe(database, sqlText) {
  resolveTestPassword();
  const sql = postgres(connectionUrl("postgres", database), { max: 1 });
  try {
    return await sql.unsafe(sqlText, [], { simple: true });
  } finally {
    await sql.end({ timeout: 5 });
  }
}

/** @param {string} sqlText @param {string} [database] */
export async function adminSql(sqlText, database = "postgres") {
  if (dockerDbRunning()) return psqlDocker(database, sqlText);
  await tcpUnsafe(database, sqlText);
  return "";
}

/** @param {string} sqlText @param {string} [database] */
export async function adminRows(sqlText, database = "postgres") {
  if (dockerDbRunning()) {
    const out = psqlDocker(database, sqlText);
    if (!out) return [];
    return out.split("\n").filter(Boolean).map((line) => ({ raw: line }));
  }
  const rows = await tcpUnsafe(database, sqlText);
  return Array.isArray(rows) ? rows : [];
}
