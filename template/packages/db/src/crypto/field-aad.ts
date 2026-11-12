/** Binding context for AES-GCM AAD on sensitive columns. */
export type SensitiveFieldRef = {
  schema: string;
  table: string;
  column: string;
  rowId: string;
};

/** AAD = `schema.table.column:rowId` — copy to another row/column fails open. */
export function fieldAad(ref: SensitiveFieldRef): string {
  const { schema, table, column, rowId } = ref;
  if (!schema || !table || !column || !rowId) {
    throw new Error("SensitiveFieldRef requires schema, table, column, rowId");
  }
  return `${schema}.${table}.${column}:${rowId}`;
}
