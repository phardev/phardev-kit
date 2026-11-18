import type { Sql } from "@repo/db";

export type ScheduledOptions = {
  sql: Sql;
  /** Days to keep processed inbound raw_body (kit.config). */
  inboundRawRetentionDays: number;
};

/**
 * Purge ciphertext raw_body on processed inbound events older than N days.
 * Part B wires encryption; Part A already clears the column.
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

/** Placeholder scheduled sync — Part B fills cursors. */
export async function runScheduledTasks(
  opts: ScheduledOptions,
): Promise<{ purged: number }> {
  const purged = await purgeProcessedInboundRaw(opts);
  return { purged };
}
