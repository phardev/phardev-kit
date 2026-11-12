import type { AuditEntry, AuditWriter, SensitiveReadSummary } from "@repo/db";
import { ForbiddenError } from "./errors.ts";

export function sensitiveMeta(summary: SensitiveReadSummary) {
  if (summary.rowCount === 0) return undefined;
  return {
    sensitiveColumns: summary.columns.map(
      (c) => `${c.schema}.${c.table}.${c.column}`,
    ),
    sensitiveRowCount: summary.rowCount,
  };
}

export function auditEntry(
  base: Omit<AuditEntry, "result" | "meta">,
  result: AuditEntry["result"],
  meta?: AuditEntry["meta"],
): AuditEntry {
  return meta === undefined ? { ...base, result } : { ...base, result, meta };
}

export async function writeActionAudit(
  audit: AuditWriter | undefined,
  entry: AuditEntry,
): Promise<void> {
  if (!audit) return;
  await audit.write(entry);
}

export function errorAuditMeta(err: unknown) {
  return {
    errorCode: err instanceof Error ? err.name || "Error" : "Error",
  };
}

export function isDenied(err: unknown): boolean {
  return err instanceof ForbiddenError;
}
