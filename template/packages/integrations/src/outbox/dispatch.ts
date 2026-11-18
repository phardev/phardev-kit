import type { SensitiveCrypto, Sql } from "@repo/db";
import { mapToSafeOutboxCode, sanitizeLastError } from "../last-error.ts";
import { withTimeout, TimeoutError } from "../timeout.ts";
import { isNonRetriable } from "./errors.ts";
import {
  DEFAULT_RETRY_POLICY,
  nextAttemptAt,
  type RetryPolicy,
} from "./retry.ts";
import type { OutboxRow } from "../worker/outbox-loop.ts";

export type OutboundHandler = (input: {
  service: string;
  operation: string;
  payload: unknown;
  signal: AbortSignal;
  /** Outbox message id — pass to provider when it supports idempotency keys. */
  idempotencyKey: string;
}) => Promise<void>;

export type DispatchOptions = {
  sql: Sql;
  sensitive: SensitiveCrypto;
  handlers: Record<string, OutboundHandler>;
  timeoutMs: number;
  retry?: RetryPolicy;
  onDead?: (row: OutboxRow, error: string) => void;
};

export async function dispatchClaimedRow(
  opts: DispatchOptions,
  row: OutboxRow & { payload: string; attempts: number },
): Promise<"sent" | "retry" | "dead"> {
  const policy = opts.retry ?? DEFAULT_RETRY_POLICY;
  const handler = opts.handlers[row.service];

  try {
    if (!handler) {
      throw Object.assign(new Error(`no handler for service ${row.service}`), {
        retriable: false,
        code: "NO_HANDLER",
      });
    }
    const plaintext = await opts.sensitive.decrypt(row.payload, {
      schema: "app",
      table: "outbox",
      column: "payload",
      rowId: row.id,
    });
    const payload = JSON.parse(plaintext) as unknown;
    await withTimeout(
      (signal) =>
        handler({
          service: row.service,
          operation: row.operation,
          payload,
          signal,
          idempotencyKey: row.id,
        }),
      { ms: opts.timeoutMs },
    );
    await opts.sql`
      UPDATE app.outbox
      SET status = 'sent', processing_until = NULL, last_error = NULL,
          updated_at = now()
      WHERE id = ${row.id}::uuid
    `;
    return "sent";
  } catch (err) {
    const rawCode =
      err instanceof TimeoutError
        ? "EXTERNAL_TIMEOUT"
        : err instanceof Error && "code" in err
          ? String((err as { code: unknown }).code)
          : "UNKNOWN";
    const code = mapToSafeOutboxCode(rawCode);
    const httpStatus =
      typeof err === "object" &&
      err !== null &&
      "httpStatus" in err &&
      typeof (err as { httpStatus: unknown }).httpStatus === "number"
        ? (err as { httpStatus: number }).httpStatus
        : undefined;
    const sanitizeInput: Parameters<typeof sanitizeLastError>[0] = {
      code,
      name: err instanceof Error ? err.name : "Error",
    };
    if (httpStatus !== undefined) sanitizeInput.httpStatus = httpStatus;
    const lastError = sanitizeLastError(sanitizeInput);

    if (isNonRetriable(err) || row.attempts >= policy.maxAttempts) {
      await opts.sql`
        UPDATE app.outbox
        SET status = 'dead', processing_until = NULL,
            last_error = ${lastError}, updated_at = now()
        WHERE id = ${row.id}::uuid
      `;
      opts.onDead?.(row, lastError);
      return "dead";
    }

    const next = nextAttemptAt(row.attempts, policy);
    await opts.sql`
      UPDATE app.outbox
      SET status = 'pending', processing_until = NULL,
          next_attempt_at = ${next}, last_error = ${lastError},
          updated_at = now()
      WHERE id = ${row.id}::uuid
    `;
    return "retry";
  }
}
