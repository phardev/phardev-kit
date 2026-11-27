import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";
import { getClassification, type DataClass } from "../meta.ts";

export type RgpdPersonalDataClass = Extract<
  DataClass,
  "personnel" | "sensible"
>;

/** Column included in RGPD export and account erasure (ADR-0008). */
export type RgpdPersonalColumn = {
  schema: string;
  table: string;
  column: string;
  dataClass: RgpdPersonalDataClass;
};

/**
 * List `personnel` + `sensible` columns for RGPD export and account deletion.
 * Classification is the single source of truth (ADR-0008).
 */
export function rgpdPersonalColumnsFromTables(
  tables: readonly PgTable[],
): RgpdPersonalColumn[] {
  /** @type {RgpdPersonalColumn[]} */
  const out = [];
  for (const table of tables) {
    const cfg = getTableConfig(table);
    const schema = cfg.schema ?? "public";
    for (const col of cfg.columns) {
      const dataClass = getClassification(col);
      if (dataClass === "personnel" || dataClass === "sensible") {
        out.push({
          schema,
          table: cfg.name,
          column: col.name,
          dataClass,
        });
      }
    }
  }
  return out;
}
