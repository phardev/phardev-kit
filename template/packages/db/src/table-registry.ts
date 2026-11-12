import type { PgTable } from "drizzle-orm/pg-core";

const tables: PgTable[] = [];

/** Register a defineTable / defineSchemaTable result for classification scans. */
export function registerTable(table: PgTable): void {
  if (!tables.includes(table)) tables.push(table);
}

/** Snapshot of registered tables (classification registry). */
export function listRegisteredTables(): readonly PgTable[] {
  return tables;
}

/** @internal tests */
export function resetRegisteredTablesForTests(): void {
  tables.length = 0;
}
