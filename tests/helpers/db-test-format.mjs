/** @param {unknown} value */
export function formatCell(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "t" : "f";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value === "bigint") return value.toString();
  return null;
}

/** @param {unknown} rows */
export function formatSelectRows(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return "";
  /** @type {string[]} */
  const lines = [];
  for (const row of rows) {
    if (!row || typeof row !== "object" || Array.isArray(row)) continue;
    const cells = [];
    let skip = false;
    for (const v of Object.values(row)) {
      const cell = formatCell(v);
      if (cell === null) {
        skip = true;
        break;
      }
      cells.push(cell);
    }
    if (!skip && cells.length > 0) lines.push(cells.join("|"));
  }
  return lines.join("\n");
}
