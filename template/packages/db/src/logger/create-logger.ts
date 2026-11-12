import type { PgTable } from "drizzle-orm/pg-core";
import pino from "pino";
import type { Logger } from "pino";
import { redactionPathsFromTables } from "./redaction-paths.ts";

export type CreateLoggerOptions = {
  /** Tables whose personnel/sensible columns feed redact paths. */
  tables?: readonly PgTable[];
  level?: string;
  /** Extra redact paths (merged). */
  paths?: readonly string[];
};

/** Shared pino logger — personnel/sensible never in clear (ADR-0008 / 0013). */
export function createLogger(opts: CreateLoggerOptions = {}): Logger {
  const fromSchema = redactionPathsFromTables(opts.tables ?? []);
  const paths = [...new Set([...fromSchema, ...(opts.paths ?? [])])];
  return pino({
    level: opts.level ?? "info",
    redact: { paths, censor: "[Redacted]" },
  });
}
