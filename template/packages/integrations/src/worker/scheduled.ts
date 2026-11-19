import {
  createAuditWriter,
  memoryReencryptStore,
  runReencryptBatch,
  WORKER_REENCRYPT_TARGETS,
  type KeyProvider,
  type ReencryptStateStore,
  type Sql,
} from "@repo/db";

export type ScheduledOptions = {
  sql: Sql;
  /** Days to keep processed inbound raw_body (kit.config). */
  inboundRawRetentionDays: number;
  keyProvider?: KeyProvider;
  reencryptStore?: ReencryptStateStore;
  reencryptBatchSize?: number;
};

/**
 * Purge ciphertext raw_body on processed inbound events older than N days.
 */
export async function purgeProcessedInboundRaw(
  opts: ScheduledOptions,
): Promise<number> {
  const days = opts.inboundRawRetentionDays;
  const rows = await opts.sql`
    UPDATE app.inbound_event
    SET raw_body = '',
        updated_at = now()
    WHERE status = 'processed'
      AND processed_at IS NOT NULL
      AND processed_at < now() - (${days}::text || ' days')::interval
      AND raw_body <> ''
    RETURNING id
  `;
  return rows.length;
}

/** One re-encrypt batch when a KeyProvider with previous keys is configured. */
export async function runEnvelopeReencrypt(
  opts: ScheduledOptions,
): Promise<{ reencrypted: number; done: boolean }> {
  if (!opts.keyProvider) return { reencrypted: 0, done: true };
  const store = opts.reencryptStore ?? memoryReencryptStore();
  const result = await runReencryptBatch({
    sql: opts.sql,
    provider: opts.keyProvider,
    audit: createAuditWriter(opts.sql),
    targets: WORKER_REENCRYPT_TARGETS,
    store,
    batchSize: opts.reencryptBatchSize ?? 50,
  });
  return { reencrypted: result.reencrypted, done: result.done };
}

/** Scheduled purge + optional envelope re-encrypt batch. */
export async function runScheduledTasks(
  opts: ScheduledOptions,
): Promise<{ purged: number; reencrypted: number }> {
  const purged = await purgeProcessedInboundRaw(opts);
  const { reencrypted } = await runEnvelopeReencrypt(opts);
  return { purged, reencrypted };
}
