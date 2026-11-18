import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";

export function tableLabel(table: PgTable): string {
  const { schema, name } = getTableConfig(table);
  return schema ? `${schema}.${name}` : name;
}
