/**
 * Kit requires PostgreSQL 17+ (transaction_timeout / #96).
 * Fail closed with an explicit kit message — not a raw GUC error.
 */

export const MIN_POSTGRES_VERSION_NUM = 170_000;

export class PostgresVersionError extends Error {
  /** @param {string} message */
  constructor(message) {
    super(message);
    this.name = "PostgresVersionError";
    this.code = "POSTGRES_VERSION_REQUIRED";
  }
}

/**
 * @param {number} versionNum server_version_num
 * @param {string} [versionLabel] human-readable server_version
 */
export function formatPostgresVersionRequiredMessage(
  versionNum,
  versionLabel,
) {
  const detected =
    versionLabel && String(versionLabel).trim().length > 0
      ? String(versionLabel).trim()
      : String(versionNum);
  return `PostgreSQL 17 ou plus est requis (version détectée : ${detected})`;
}

/**
 * @param {import("postgres").Sql} sql
 */
export async function assertPostgres17OrThrow(sql) {
  const rows = await sql`
    SELECT
      current_setting('server_version_num')::int AS n,
      current_setting('server_version') AS v
  `;
  const n = Number(rows[0]?.n);
  const v = String(rows[0]?.v ?? "");
  if (!Number.isFinite(n) || n < MIN_POSTGRES_VERSION_NUM) {
    throw new PostgresVersionError(
      formatPostgresVersionRequiredMessage(n, v),
    );
  }
}
