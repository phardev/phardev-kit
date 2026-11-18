import {
  createSensitiveCrypto,
  createSensitiveReadCollector,
  type KeyProvider,
  type Sql,
} from "@repo/db";
import {
  dispatchClaimedRow,
  type OutboundHandler,
} from "../outbox/dispatch.ts";
import { pollOutboxOnce, type OutboxRow } from "./outbox-loop.ts";
import { runScheduledTasks } from "./scheduled.ts";

export type RunTickOptions = {
  sql: Sql;
  keyProvider: KeyProvider | undefined;
  handlers: Record<string, OutboundHandler>;
  bailInterval: string;
  batchSize: number;
  timeoutMs: number;
  inboundRawRetentionDays: number;
  onDead?: (row: OutboxRow, error: string) => void;
  /** Shared across ticks so re-encrypt resumes mid-run. */
  reencryptStore?: import("@repo/db").ReencryptStateStore;
};

/** One outbox poll + scheduled purge / re-encrypt cycle. */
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
  if (opts.reencryptStore) scheduled.reencryptStore = opts.reencryptStore;
  await runScheduledTasks(scheduled);
}
