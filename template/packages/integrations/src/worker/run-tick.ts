import {
  createSensitiveCrypto,
  createSensitiveReadCollector,
  type KeyProvider,
  type Sql,
} from "@repo/db";
import { mapToSafeOutboxCode, sanitizeLastError } from "../last-error.ts";
import {
  dispatchClaimedRow,
  type OutboundHandler,
} from "../outbox/dispatch.ts";
import { withTimeout } from "../timeout.ts";
import { pollOutboxOnce, type OutboxRow } from "./outbox-loop.ts";
import { runScheduledTasks } from "./scheduled.ts";

/** Optional project job after outbox/scheduled (#118 / kit-proposal 032). */
export type WorkerProjectJob = {
  name: string;
  /** `signal` is aborted when `timeoutMs` elapses — honour it to stop work. */
  run: (sql: Sql, signal: AbortSignal) => Promise<void>;
  timeoutMs?: number;
};

export type RunTickOptions = {
  sql: Sql;
  keyProvider: KeyProvider | undefined;
  handlers: Record<string, OutboundHandler>;
  bailInterval: string;
  batchSize: number;
  timeoutMs: number;
  inboundRawRetentionDays: number;
  onDead?: (row: OutboxRow, error: string) => void;
  /** Après outbox + scheduled ; défaut = aucun (rétrocompatible). */
  projectJobs?: readonly WorkerProjectJob[];
};

/** One outbox poll + scheduled purge / re-encrypt + optional project jobs. */
export async function runWorkerTick(opts: RunTickOptions): Promise<void> {
  await pollOutboxOnce({
    sql: opts.sql,
    bailInterval: opts.bailInterval,
    batchSize: opts.batchSize,
    onClaimed: async (row) => {
      if (!opts.keyProvider) return;
      const reads = createSensitiveReadCollector();
      const sensitive = createSensitiveCrypto(opts.keyProvider, { reads });
      const dispatchOpts: Parameters<typeof dispatchClaimedRow>[0] = {
        sql: opts.sql,
        sensitive,
        handlers: opts.handlers,
        timeoutMs: opts.timeoutMs,
      };
      if (opts.onDead) dispatchOpts.onDead = opts.onDead;
      await dispatchClaimedRow(dispatchOpts, row);
      reads.drain();
    },
  });
  const scheduled: Parameters<typeof runScheduledTasks>[0] = {
    sql: opts.sql,
    inboundRawRetentionDays: opts.inboundRawRetentionDays,
  };
  if (opts.keyProvider) scheduled.keyProvider = opts.keyProvider;
  await runScheduledTasks(scheduled);

  for (const job of opts.projectJobs ?? []) {
    const name = job.name;
    const ms = job.timeoutMs ?? opts.timeoutMs;
    try {
      await withTimeout(async (signal) => job.run(opts.sql, signal), { ms });
    } catch (err) {
      const code =
        err instanceof Error && "code" in err
          ? mapToSafeOutboxCode(String((err as { code: unknown }).code))
          : "UNKNOWN";
      console.error(
        JSON.stringify({
          alert: "worker_project_job_error",
          name: typeof name === "string" ? name : "job",
          errorName: err instanceof Error ? err.name : "Error",
          code: sanitizeLastError({
            code,
            name: err instanceof Error ? err.name : "Error",
          }),
        }),
      );
    }
  }
}
