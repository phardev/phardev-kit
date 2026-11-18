import postgres from "postgres";
import { resolveTestPassword } from "../../scripts/db-test-env.mjs";
import { connectionUrl } from "./db-test-url.mjs";
import { formatSelectRows } from "./db-test-format.mjs";
import { dockerDbRunning, psqlSuperDocker } from "./db-test-docker.mjs";

/** @type {import("postgres").Sql | null} */
let superSql = null;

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
export async function tcpAsLogin(login, setRole, sqlText) {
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

export async function closeDbHelpers() {
  if (superSql) {
    await superSql.end({ timeout: 5 });
    superSql = null;
  }
}
