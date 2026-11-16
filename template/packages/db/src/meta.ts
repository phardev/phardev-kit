/** Column / table metadata registries readable by the schema linter (Lot 4a). */

export type DataClass =
  | "public"
  | "interne"
  | "confidentiel"
  | "personnel"
  | "sensible";

const classificationByColumn = new WeakMap<object, DataClass>();
const nullableReasonByColumn = new WeakMap<object, string>();
/** True when `.references(..., { onDelete })` set onDelete explicitly (not drizzle default). */
const explicitOnDeleteByColumn = new WeakMap<object, boolean>();
/** Tables that must emit FORCE ROW LEVEL SECURITY (Drizzle has no forceRLS API yet). */
const forceRlsTables = new WeakSet<object>();
/** Columns created via pkUuidV7() (ADR-0005). */
const pkUuidV7Columns = new WeakSet<object>();
/** Tables created via defineTable / defineSchemaTable. */
const definedViaHelper = new WeakSet<object>();
/** Money columns: integer cents or numeric (ADR-0005). */
const moneyKindByColumn = new WeakMap<object, "cents" | "numeric">();
/** Float/real/double allowed only with explicit justification. */
const floatReasonByColumn = new WeakMap<object, string>();
/** App-schema token columns that must be hashed + have expiry. */
const hashedTokenColumns = new WeakSet<object>();
/** Index builders / indexes with a query justification. */
const indexJustificationByIndex = new WeakMap<object, string>();
/** Name → justification (Drizzle materializes new index objects). */
const indexJustificationByName = new Map<string, string>();

/** @internal — used by classify helpers and defineTable transfer. */
export function setClassification(column: object, dataClass: DataClass): void {
  classificationByColumn.set(column, dataClass);
}

/** @internal — used by nullable() and defineTable transfer. */
export function setNullableReason(column: object, reason: string): void {
  nullableReasonByColumn.set(column, reason);
}

export function getClassification(column: object): DataClass | undefined {
  return classificationByColumn.get(column);
}

export function getNullableReason(column: object): string | undefined {
  return nullableReasonByColumn.get(column);
}

/** @internal */
export function setExplicitOnDelete(column: object, explicit: boolean): void {
  explicitOnDeleteByColumn.set(column, explicit);
}

export function hasExplicitOnDelete(column: object): boolean {
  return explicitOnDeleteByColumn.get(column) === true;
}

/** Mark a table as requiring FORCE ROW LEVEL SECURITY in migrations. */
export function markForceRls(table: object): void {
  forceRlsTables.add(table);
}

export function hasForceRls(table: object): boolean {
  return forceRlsTables.has(table);
}

/** Mark a column as produced by pkUuidV7() for the schema linter. */
export function markPkUuidV7(column: object): void {
  pkUuidV7Columns.add(column);
}

export function isPkUuidV7(column: object): boolean {
  return pkUuidV7Columns.has(column);
}

/** @internal */
export function markDefinedTable(table: object): void {
  definedViaHelper.add(table);
}

export function isDefinedTable(table: object): boolean {
  return definedViaHelper.has(table);
}

/** @internal */
export function markMoney(column: object, kind: "cents" | "numeric"): void {
  moneyKindByColumn.set(column, kind);
}

export function getMoneyKind(
  column: object,
): "cents" | "numeric" | undefined {
  return moneyKindByColumn.get(column);
}

/** @internal */
export function setFloatReason(column: object, reason: string): void {
  floatReasonByColumn.set(column, reason);
}

export function getFloatReason(column: object): string | undefined {
  return floatReasonByColumn.get(column);
}

/** @internal */
export function markHashedToken(column: object): void {
  hashedTokenColumns.add(column);
}

export function isHashedToken(column: object): boolean {
  return hashedTokenColumns.has(column);
}

/** @internal */
export function setIndexJustification(index: object, reason: string): void {
  indexJustificationByIndex.set(index, reason);
  const name = (index as { config?: { name?: string } }).config?.name;
  if (name) indexJustificationByName.set(name, reason);
}

export function getIndexJustification(index: object): string | undefined {
  const direct = indexJustificationByIndex.get(index);
  if (direct) return direct;
  const name = (index as { config?: { name?: string } }).config?.name;
  return name ? indexJustificationByName.get(name) : undefined;
}
