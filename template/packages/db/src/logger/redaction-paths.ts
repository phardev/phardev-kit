import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";
import { getClassification } from "../meta.ts";

/** Always redact these keys even before schema scan. */
export const DEFAULT_REDACT_PATHS = [
  "email",
  "nir",
  "*.email",
  "*.nir",
  "password",
  "secret",
  "token",
  "backupCodes",
  "backup_codes",
  "authorization",
] as const;

/**
 * Build pino redact paths from column classification (personnel + sensible).
 */
export function redactionPathsFromTables(tables: readonly PgTable[]): string[] {
  const paths = new Set<string>(DEFAULT_REDACT_PATHS);
  for (const table of tables) {
    for (const col of getTableConfig(table).columns) {
      const dataClass = getClassification(col);
      if (dataClass === "personnel" || dataClass === "sensible") {
        paths.add(col.name);
        paths.add(`*.${col.name}`);
      }
    }
  }
  return [...paths];
}
