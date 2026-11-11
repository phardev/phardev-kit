import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";
import {
  LOGIN,
  composeFile,
  connectionUrl,
  repoRoot,
  resolveTestPassword,
} from "../../scripts/db-test-env.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
export { LOGIN, connectionUrl, repoRoot, resolveTestPassword };
/** @deprecated */
export const requireTestPassword = resolveTestPassword;

/** Path to template tree (for password-scan tests). */
export const templateRoot = resolve(__dirname, "../../template");

/** @type {import("postgres").Sql | null} */
let superSql = null;

function dockerDbRunning() {
  const result = spawnSync(
    "docker",
    ["compose", "-f", composeFile, "ps", "-q", "db-test"],
    { cwd: repoRoot, encoding: "utf8" },
  );
  return result.status === 0 && Boolean(result.stdout?.trim());
}

/**
 * Local disposable DB: docker exec (socket trust). CI: TCP with env password.
 * @param {string} sqlText
 * @returns {string}
 */
function psqlSuperSync(sqlText) {
  if (dockerDbRunning()) {
    const result = spawnSync(
      "docker",
      [
        "compose",
        "-f",
        composeFile,
        "exec",
        "-T",
        "db-test",
        "psql",
        "-v",
        "ON_ERROR_STOP=1",
        "-q",
        "-U",
        "postgres",
        "-d",
        "phardev_kit_test",
        "-t",
        "-A",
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

  throw new Error(
    "No local db-test container — use TCP helpers (CI) or pnpm db:test:up",
  );
}

function getSuperSql() {
  const password = resolveTestPassword();
  if (!superSql) {
    superSql = postgres(connectionUrl("postgres", password), { max: 1 });
  }
  return superSql;
}

/**
 * @param {string} sqlText
 * @returns {Promise<string>}
 */
export async function psqlSuper(sqlText) {
  if (dockerDbRunning()) {
    return psqlSuperSync(sqlText);
  }
  const sql = getSuperSql();
  const rows = await sql.unsafe(sqlText);
  if (!Array.isArray(rows) || rows.length === 0) return "";
  if (typeof rows[0] === "object" && rows[0] !== null) {
    return rows
      .map((row) =>
        Object.values(row)
          .map((v) => {
            if (typeof v === "boolean") return v ? "t" : "f";
            return String(v ?? "");
          })
          .join("|"),
      )
      .join("\n");
  }
  return String(rows);
}

/**
 * @param {"migrator"|"app"|"lecture"} carrier
 * @param {string} sqlText
 */
export async function psqlAs(carrier, sqlText) {
  const login = LOGIN[carrier];
  if (!login) throw new Error(`unknown carrier: ${carrier}`);
  return psqlSuper(`
SET SESSION AUTHORIZATION ${login};
SET ROLE ${carrier};
${sqlText}
`);
}

/**
 * @param {"migrator"|"app"|"lecture"} carrier
 * @param {string} sqlText
 */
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

/**
 * Align LOGIN role passwords with this process's resolved password (TCP clients).
 */
export async function syncLoginPasswords() {
  const password = resolveTestPassword();
  const lit = `'${password.replaceAll("'", "''")}'`;
  await psqlSuper(`
ALTER ROLE ${LOGIN.migrator} WITH PASSWORD ${lit};
ALTER ROLE ${LOGIN.app} WITH PASSWORD ${lit};
ALTER ROLE ${LOGIN.lecture} WITH PASSWORD ${lit};
`);
  return password;
}

export async function closeDbHelpers() {
  if (superSql) {
    await superSql.end({ timeout: 5 });
    superSql = null;
  }
}
