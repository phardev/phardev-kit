import pino from "pino";
import type { Logger } from "pino";
import { ensureClassificationRegistry } from "../ensure-classification-registry.ts";
import { listRegisteredTables } from "../table-registry.ts";
import { redactionPathsFromTables } from "./redaction-paths.ts";

export type CreateLoggerOptions = {
  level?: string;
  /** Extra redact paths (merged with classification registry). */
  paths?: readonly string[];
  /**
   * @internal tests only — skip schema auto-load so empty-registry throw can be asserted.
   */
  skipEnsureRegistry?: boolean;
};

/**
 * Shared pino logger — classification registry is loaded automatically (ADR-0008 / 0013).
 * Cannot create a logger without a non-empty classification registry.
 */
export function createLogger(opts: CreateLoggerOptions = {}): Logger {
  if (!opts.skipEnsureRegistry) {
    ensureClassificationRegistry();
  }
  const tables = listRegisteredTables();
  if (tables.length === 0) {
    throw new Error(
      "createLogger: classification registry is empty — schema tables required",
    );
  }
  const fromSchema = redactionPathsFromTables(tables);
  const paths = [...new Set([...fromSchema, ...(opts.paths ?? [])])];
  return pino({
    level: opts.level ?? "info",
    redact: { paths, censor: "[Redacted]" },
  });
}
