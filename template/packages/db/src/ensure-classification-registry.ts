import { isDefinedTable } from "./meta.ts";
import * as schema from "./schema.ts";
import {
  listRegisteredTables,
  registerTable,
} from "./table-registry.ts";

/**
 * Ensure defineTable side-effects are reflected in the classification registry.
 * Safe after `resetRegisteredTablesForTests()` — re-registers schema tables.
 */
export function ensureClassificationRegistry(): void {
  if (listRegisteredTables().length > 0) return;
  for (const value of Object.values(schema)) {
    if (value && typeof value === "object" && isDefinedTable(value)) {
      registerTable(value as Parameters<typeof registerTable>[0]);
    }
  }
}
