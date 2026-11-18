import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";
import {
  DB_NAME,
  LOGIN,
  connectionUrl as baseConnectionUrl,
  getComposeFile,
  repoRoot,
  resolveTestPassword,
} from "../../scripts/db-test-env.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
export { LOGIN, repoRoot, resolveTestPassword };
/** @deprecated */
export const requireTestPassword = resolveTestPassword;

/** Path to template tree (for password-scan tests). */
export const templateRoot = resolve(__dirname, "../../template");

/** @type {string | null} */
let activeFileDb = null;

/** @param {string} name */
export function setActiveFileDb(name) {
  activeFileDb = name;
}

export function clearActiveFileDb() {
  activeFileDb = null;
}

export function getActiveDbName() {
  return activeFileDb ?? process.env.PHARDEV_TEST_DB ?? DB_NAME;
}

/**
 * Connection URL honoring the per-file cloned database when active.
 * @param {string} user
 * @param {string} [database]
 * @param {string} [password]
 */
export function connectionUrl(user, database, password) {
  return baseConnectionUrl(user, database ?? getActiveDbName(), password);
}

/** @type {import("postgres").Sql | null} */
let superSql = null;

function dockerDbRunning() {
  const result = spawnSync(
    "docker",
    ["compose", "-f", getComposeFile(), "ps", "-q", "db-test"],
    { cwd: repoRoot, encoding: "utf8" },
  );
  return result.status === 0 && Boolean(result.stdout?.trim());
}

/** @param {unknown} value */
function formatCell(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "t" : "f";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value === "bigint") return value.toString();
  return null;
}

/** @param {unknown} rows */
function formatSelectRows(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return "";
  /** @type {string[]} */
  const lines = [];
  for (const row of rows) {
    if (!row || typeof row !== "object" || Array.isArray(row)) continue;
    const cells = [];
    let skip = false;
    for (const v of Object.values(row)) {
      const cell = formatCell(v);
      if (cell === null) {
        skip = true;
        break;
      }
      cells.push(cell);
    }
    if (!skip && cells.length > 0) lines.push(cells.join("|"));
  }
  return lines.join("\n");
}

/** @param {string} sqlText */
function psqlSuperDocker(sqlText) {
  const result = spawnSync(
    "docker",
    [
      "compose", "-f", getComposeFile(), "exec", "-T", "db-test",
      "psql", "-v", "ON_ERROR_STOP=1", "-q",
      "-U", "postgres", "-d", getActiveDbName(), "-t", "-A",
    ],
    {
      cwd: repoRoot,
      encoding: "utf8",
      input: sqlText,
      env: process.env,
    },
  );
  if (result.status !== 0) {
    throw new Error((result.stderr || result.stdout || "psql failed").trim());
  }
  return (result.stdout || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(
      (line) =>
        line &&
        !/^(SET|CREATE|INSERT|UPDATE|DELETE|GRANT|ALTER|DROP|TRUNCATE)\b/.test(
          line,
        ),
    )
    .join("\n");
}

function getSuperSql() {
  resolveTestPassword();
  if (!superSql) {
    superSql = postgres(connectionUrl("postgres"), { max: 1 });
  }
  return superSql;
}

/**
 * @param {string} login
 * @param {string | null} setRole
 * @param {string} sqlText
 */
async function tcpAsLogin(login, setRole, sqlText) {
  const sql = postgres(connectionUrl(login), { max: 1 });
  try {
    if (setRole) await sql.unsafe(`SET ROLE ${setRole}`);
    const rows = await sql.unsafe(sqlText, [], { simple: true });
    return formatSelectRows(rows);
  } finally {
    await sql.end({ timeout: 5 });
  }
}

/** @param {string} sqlText */
export async function psqlSuper(sqlText) {
  if (dockerDbRunning()) return psqlSuperDocker(sqlText);

  const trimmed = sqlText.trim();
  const authMatch = trimmed.match(
    /^SET\s+SESSION\s+AUTHORIZATION\s+(\w+)\s*;\s*([\s\S]*)$/i,
  );
  if (authMatch) {
    const login = authMatch[1];
    let rest = authMatch[2].trim();
    let role = null;
    const roleMatch = rest.match(/^SET\s+ROLE\s+(\w+)\s*;\s*([\s\S]*)$/i);
    if (roleMatch) {
      role = roleMatch[1];
      rest = roleMatch[2].trim();
    }
    return tcpAsLogin(login, role, rest);
  }

  const sql = getSuperSql();
  const rows = await sql.unsafe(trimmed, [], { simple: true });
  return formatSelectRows(rows);
}

/** @typedef {"migrator"|"app"|"lecture"|"auth"|"worker"|"ingest"} Carrier */

/** @type {Record<Carrier, string>} */
export const ROLE_FOR = {
  migrator: "migrator",
  app: "app",
  lecture: "lecture",
  auth: "auth_svc",
  worker: "worker",
  ingest: "ingest",
};

/**
 * postgres.js client as LOGIN carrier with SET ROLE (max 1 — role sticks).
 * @param {Carrier} carrier
 * @param {{ prepare?: boolean }} [options]
 */
export async function createCarrierDb(carrier, options = {}) {
  const login = LOGIN[carrier];
  const role = ROLE_FOR[carrier];
  if (!login || !role) throw new Error(`unknown carrier: ${carrier}`);
  const { createDb } = await import(
    "../../template/packages/db/src/client.ts"
  );
  const sql = createDb(connectionUrl(login), {
    max: 1,
    prepare: options.prepare ?? true,
  });
  await sql.unsafe(`SET ROLE ${role}`);
  return sql;
}

/** @param {Carrier} carrier @param {string} sqlText */
export async function psqlAs(carrier, sqlText) {
  const login = LOGIN[carrier];
  const role = ROLE_FOR[carrier];
  if (!login || !role) throw new Error(`unknown carrier: ${carrier}`);
  if (dockerDbRunning()) {
    return psqlSuperDocker(`
SET SESSION AUTHORIZATION ${login};
SET ROLE ${role};
${sqlText}
`);
  }
  return tcpAsLogin(login, role, sqlText);
}

/** @param {Carrier} carrier @param {string} sqlText */
export async function tryPsqlAs(carrier, sqlText) {
  try {
    const stdout = await psqlAs(carrier, sqlText);
    return { ok: true, error: "", stdout };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
      stdout: "",
    };
  }
}

export async function syncLoginPasswords() {
  const { syncLoginPasswords: sync } = await import(
    "../../template/.kit/scripts/db-test/sync-logins.mjs"
  );
  return sync();
}

export async function closeDbHelpers() {
  if (superSql) {
    await superSql.end({ timeout: 5 });
    superSql = null;
  }
}
