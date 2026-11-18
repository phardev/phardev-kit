import type { Sql } from "@repo/db";

export type ProcessInboundResult =
  | { status: "processed"; id: string }
  | { status: "already_processed"; id: string }
  | { status: "missing"; id: string };

/**
 * Idempotent mark: received → processed once. Safe under concurrent workers.
 */
export async function markInboundProcessed(
  workerSql: Sql,
  id: string,
): Promise<ProcessInboundResult> {
  const updated = await workerSql`
    UPDATE app.inbound_event
    SET status = 'processed',
        processed_at = now(),
        updated_at = now()
    WHERE id = ${id}::uuid
      AND status = 'received'
    RETURNING id::text AS id
  `;
  const first = updated[0];
  if (first) {
    return { status: "processed", id: String(first.id) };
  }

  const rows = await workerSql`
    SELECT id::text AS id, status::text AS status
    FROM app.inbound_event
    WHERE id = ${id}::uuid
    LIMIT 1
  `;
  const existing = rows[0];
  if (!existing) return { status: "missing", id };
  if (String(existing.status) === "processed") {
    return { status: "already_processed", id };
  }
  return { status: "already_processed", id };
}

/** Claim next received events for worker processing. */
export async function claimInboundBatch(
  workerSql: Sql,
  limit = 10,
): Promise<{ id: string; service: string; external_event_key: string }[]> {
  const rows = await workerSql`
    SELECT id::text AS id,
           service::text AS service,
           external_event_key::text AS external_event_key
    FROM app.inbound_event
    WHERE status = 'received'
    ORDER BY received_at
    FOR UPDATE SKIP LOCKED
    LIMIT ${limit}
  `;
  return rows.map((r) => ({
    id: String(r.id),
    service: String(r.service),
    external_event_key: String(r.external_event_key),
  }));
}
