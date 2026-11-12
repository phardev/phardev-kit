import {
  createLogger,
  type AuditEntry,
  type AuditWriter,
  type SensitiveReadSummary,
} from "@repo/db";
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

/**
 * Write audit entry. On failure: no retry — log applicatif sans PII (ADR-0008).
 */
export async function writeActionAudit(
  audit: AuditWriter,
  entry: AuditEntry,
): Promise<void> {
  try {
    await audit.write(entry);
  } catch (err) {
    try {
      createLogger().error({
        auditWriteFailed: true,
        errorCode: err instanceof Error ? err.name : "Error",
        action: entry.action,
        result: entry.result,
      });
    } catch {
      // registry may be empty in unit mocks — still no PII
      console.error(
        JSON.stringify({
          auditWriteFailed: true,
          errorCode: err instanceof Error ? err.name : "Error",
          action: entry.action,
          result: entry.result,
        }),
      );
    }
  }
}

export function errorAuditMeta(err: unknown) {
  return {
    errorCode: err instanceof Error ? err.name || "Error" : "Error",
  };
}

export function isDenied(err: unknown): boolean {
  return err instanceof ForbiddenError;
}
