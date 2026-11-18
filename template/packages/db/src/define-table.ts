import {
  getTableConfig,
  pgTable,
  type PgSchema,
  type PgTable,
  type PgTableExtraConfigValue,
} from "drizzle-orm/pg-core";
import {
  getClassification,
  getFloatReason,
  getMoneyKind,
  getNullableReason,
  isHashedToken,
  isPkUuidV7,
  markDefinedTable,
  markHashedToken,
  markMoney,
  markPkUuidV7,
  setClassification,
  setExplicitOnDelete,
  setFloatReason,
  setNullableReason,
} from "./meta.ts";
import { registerTable } from "./table-registry.ts";

type ColumnBuilders = Record<string, object>;

type BuilderFk = {
  actions?: { onDelete?: string; onUpdate?: string };
};

/**
 * Copy classification / nullable / explicit ON DELETE metadata from builders
 * onto materialized columns (Drizzle uses different object identities).
 */
export function transferColumnMeta(
  builders: ColumnBuilders,
  table: PgTable,
): void {
  const bySqlName = new Map<string, object>();
  for (const builder of Object.values(builders)) {
    const cfg = (builder as { config?: { name?: string } }).config;
    if (cfg?.name) bySqlName.set(cfg.name, builder);
  }

  for (const col of getTableConfig(table).columns) {
    const builder = bySqlName.get(col.name);
    if (!builder) continue;
    const dataClass = getClassification(builder);
    if (dataClass) setClassification(col, dataClass);
    const reason = getNullableReason(builder);
    if (reason) setNullableReason(col, reason);
    if (isPkUuidV7(builder)) markPkUuidV7(col);
    const money = getMoneyKind(builder);
    if (money) markMoney(col, money);
    const floatReason = getFloatReason(builder);
    if (floatReason) setFloatReason(col, floatReason);
    if (isHashedToken(builder)) markHashedToken(col);

    const fkConfigs = (builder as { foreignKeyConfigs?: BuilderFk[] })
      .foreignKeyConfigs;
    if (fkConfigs && fkConfigs.length > 0) {
      const explicit = fkConfigs.every(
        (fk) =>
          fk.actions != null &&
          Object.prototype.hasOwnProperty.call(fk.actions, "onDelete") &&
          fk.actions.onDelete != null,
      );
      setExplicitOnDelete(col, explicit);
    }
  }
}

/**
 * pgTable + metadata transfer so the schema linter can read classify/nullable.
 * Returns `any` for column access (`.id`) — drizzle generics fight classify wrappers.
 */
export function defineTable<T extends ColumnBuilders>(
  name: string,
  columns: T,
  // `any`: classify wrappers are builders; Drizzle .on() expects columns.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  extraConfig?: (self: any) => PgTableExtraConfigValue[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): any {
  const table = (
    extraConfig
      ? pgTable(name, columns as never, extraConfig as never)
      : pgTable(name, columns as never)
  ) as PgTable;
  transferColumnMeta(columns, table);
  markDefinedTable(table);
  registerTable(table);
  return table;
}

/**
 * schema.table(...) + metadata transfer.
 */
export function defineSchemaTable<T extends ColumnBuilders>(
  schema: PgSchema,
  name: string,
  columns: T,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  extraConfig?: (self: any) => PgTableExtraConfigValue[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): any {
  const table = (
    extraConfig
      ? schema.table(name, columns as never, extraConfig as never)
      : schema.table(name, columns as never)
  ) as PgTable;
  transferColumnMeta(columns, table);
  markDefinedTable(table);
  registerTable(table);
  return table;
}
