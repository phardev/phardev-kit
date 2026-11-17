import type { Sql } from "@repo/db";

export type OutboxLoopOptions = {
  sql: Sql;
  bailInterval: string;
  batchSize: number;
  onClaimed?: (row: ClaimedOutboxRow) => Promise<void>;
};

export type OutboxRow = {
  id: string;
  org_id: string;
  service: string;
  operation: string;
  status: string;
};

export type ClaimedOutboxRow = OutboxRow & {
  payload: string;
  attempts: number;
};

/** Reclaim rows stuck in processing past processing_until. */
export async function reclaimExpiredOutbox(sql: Sql): Promise<number> {
  const rows = await sql`
    UPDATE app.outbox
    SET status = 'pending',
        processing_until = NULL,
        updated_at = now()
    WHERE status = 'processing'
      AND processing_until IS NOT NULL
      AND processing_until < now()
    RETURNING id
  `;
  return rows.length;
}

/** Claim pending outbox rows (SKIP LOCKED) and hand to onClaimed. */
export async function pollOutboxOnce(
  opts: OutboxLoopOptions,
): Promise<number> {
  await reclaimExpiredOutbox(opts.sql);

  const claimed = await opts.sql`
    UPDATE app.outbox AS o
    SET status = 'processing',
        processing_until = now() + ${opts.bailInterval}::interval,
        attempts = o.attempts + 1,
        updated_at = now()
    WHERE o.id IN (
      SELECT id
      FROM app.outbox
      WHERE status = 'pending'
        AND next_attempt_at <= now()
      ORDER BY next_attempt_at
      FOR UPDATE SKIP LOCKED
      LIMIT ${opts.batchSize}
    )
    RETURNING o.id, o.org_id, o.service, o.operation, o.status,
              o.payload, o.attempts
  `;

  for (const row of claimed) {
    if (opts.onClaimed) {
      await opts.onClaimed({
        id: String(row.id),
        org_id: String(row.org_id),
        service: String(row.service),
        operation: String(row.operation),
        status: String(row.status),
        payload: String(row.payload),
        attempts: Number(row.attempts),
      });
    }
  }
  return claimed.length;
}
