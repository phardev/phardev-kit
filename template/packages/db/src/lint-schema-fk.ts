import type { LintIssue } from "./lint-types.ts";
import { hasExplicitOnDelete } from "./meta.ts";

function isIdColumn(name: string): boolean {
  return /_id$/i.test(name);
}

/**
 * @param {Map<string, { onDelete: string | undefined }>} fksByColumn
 */
export function lintIdForeignKey(
  label: string,
  col: { name: string },
  fksByColumn: Map<string, { onDelete: string | undefined }>,
  issues: LintIssue[],
): void {
  if (!isIdColumn(col.name)) return;
  const fk = fksByColumn.get(col.name);
  if (!fk) {
    issues.push({
      rule: "fk-required",
      table: label,
      column: col.name,
      message: `*_id column must have a real foreign key`,
    });
  } else if (!hasExplicitOnDelete(col)) {
    issues.push({
      rule: "fk-on-delete",
      table: label,
      column: col.name,
      message: `foreign key on ${col.name} must set ON DELETE explicitly`,
    });
  }
}
