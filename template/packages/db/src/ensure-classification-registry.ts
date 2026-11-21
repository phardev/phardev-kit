import { isDefinedTable } from "./meta.ts";
import * as kitSchema from "./schema.ts";
import * as projectSchema from "./schema/index.ts";
import {
  listRegisteredTables,
  registerTable,
} from "./table-registry.ts";

function registerExports(mod: Record<string, unknown>): void {
  for (const value of Object.values(mod)) {
    if (value && typeof value === "object" && isDefinedTable(value)) {
      registerTable(value as Parameters<typeof registerTable>[0]);
    }
  }
}

/**
 * Ensure defineTable side-effects are reflected in the classification registry.
 * Safe after `resetRegisteredTablesForTests()` — re-registers kit + project tables.
 */
export function ensureClassificationRegistry(): void {
  if (listRegisteredTables().length > 0) return;
  registerExports(kitSchema as Record<string, unknown>);
  registerExports(projectSchema as Record<string, unknown>);
}
