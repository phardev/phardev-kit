import type { DataClass } from "./meta.ts";
import { setClassification } from "./meta.ts";

function classifyAs<T extends object>(dataClass: DataClass, column: T): T {
  setClassification(column, dataClass);
  return column;
}

/**
 * Marks a Drizzle column with a data class (ADR-0008).
 * Metadata is stored for the schema linter — not emitted as SQL comments alone.
 */
export const classify = {
  public: <T extends object>(column: T): T => classifyAs("public", column),
  interne: <T extends object>(column: T): T => classifyAs("interne", column),
  confidentiel: <T extends object>(column: T): T =>
    classifyAs("confidentiel", column),
  personnel: <T extends object>(column: T): T =>
    classifyAs("personnel", column),
  sensible: <T extends object>(column: T): T => classifyAs("sensible", column),
} as const;
