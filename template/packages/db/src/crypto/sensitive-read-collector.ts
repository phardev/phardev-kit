import type { SensitiveFieldRef } from "./field-aad.ts";

export type SensitiveColumnKey = {
  schema: string;
  table: string;
  column: string;
};

export type SensitiveReadSummary = {
  columns: SensitiveColumnKey[];
  /** Distinct row ids seen across decrypts in this action. */
  rowCount: number;
};

type ColBucket = {
  key: SensitiveColumnKey;
  rows: Set<string>;
};

/** Collects sensitive decrypts for one audit line at end of defineAction. */
export function createSensitiveReadCollector() {
  const byCol = new Map<string, ColBucket>();
  const allRows = new Set<string>();

  return {
    record(ref: SensitiveFieldRef): void {
      const colKey = `${ref.schema}.${ref.table}.${ref.column}`;
      let bucket = byCol.get(colKey);
      if (!bucket) {
        bucket = {
          key: {
            schema: ref.schema,
            table: ref.table,
            column: ref.column,
          },
          rows: new Set(),
        };
        byCol.set(colKey, bucket);
      }
      bucket.rows.add(ref.rowId);
      allRows.add(ref.rowId);
    },
    drain(): SensitiveReadSummary {
      const columns = [...byCol.values()].map((b) => b.key);
      const rowCount = allRows.size;
      byCol.clear();
      allRows.clear();
      return { columns, rowCount };
    },
    peek(): SensitiveReadSummary {
      return {
        columns: [...byCol.values()].map((b) => b.key),
        rowCount: allRows.size,
      };
    },
  };
}

export type SensitiveReadCollector = ReturnType<
  typeof createSensitiveReadCollector
>;
