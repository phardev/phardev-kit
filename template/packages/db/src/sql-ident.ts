/** SQL identifier validation + quoting (never concatenate raw kit.config values). */

const SQL_IDENT_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

export class SqlIdentError extends Error {
  readonly code = "SQL_IDENT_INVALID";
  constructor(message: string) {
    super(message);
    this.name = "SqlIdentError";
  }
}

/** Reject anything that is not a plain SQL identifier. */
export function assertSqlIdent(value: string, label: string): string {
  if (typeof value !== "string" || !SQL_IDENT_RE.test(value)) {
    throw new SqlIdentError(
      `${label}: invalid SQL identifier ${JSON.stringify(value)} (expected [A-Za-z_][A-Za-z0-9_]*)`,
    );
  }
  return value;
}

/** Quote a validated identifier for SQL. */
export function quoteSqlIdent(value: string, label = "ident"): string {
  const id = assertSqlIdent(value, label);
  return `"${id}"`;
}
