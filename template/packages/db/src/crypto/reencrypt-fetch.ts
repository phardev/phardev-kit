import type { Sql } from "../client.ts";
import { ENVELOPE_PREFIX } from "./envelope.ts";
import type { ReencryptTarget } from "./reencrypt-targets.ts";

type EnvelopeRow = { id: string; ciphertext: string };
type UpdateRow = { id: string; ciphertext: string; next: string };

function targetKey(t: ReencryptTarget): string {
  return `${t.schema}.${t.table}.${t.column}`;
}

/** Prefix for envelopes already on the current key (URI-encoded keyId). */
export function currentEnvelopePrefix(currentKeyId: string): string {
  return `${ENVELOPE_PREFIX}${encodeURIComponent(currentKeyId)}:`;
}

/**
 * Rows whose envelope is not on `currentKeyId` (state-based resume).
 * Fixed parameterized queries only (allowlist — no sql.unsafe).
 */
export async function fetchEnvelopeRows(
  sql: Sql,
  target: ReencryptTarget,
  currentKeyId: string,
  limit: number,
): Promise<EnvelopeRow[]> {
  const like = `${ENVELOPE_PREFIX}%`;
  const currentPrefix = currentEnvelopePrefix(currentKeyId);
  switch (targetKey(target)) {
    case "app.outbox.payload":
      return fetchOutbox(sql, like, currentPrefix, limit);
    case "app.inbound_event.raw_body":
      return fetchInbound(sql, like, currentPrefix, limit);
    case "auth.two_factor.backup_codes":
      return fetchBackupCodes(sql, like, currentPrefix, limit);
    default:
      throw new Error(`reencrypt: target not allowlisted: ${targetKey(target)}`);
  }
}

export async function updateEnvelopeRow(
  sql: Sql,
  target: ReencryptTarget,
  row: UpdateRow,
): Promise<void> {
  switch (targetKey(target)) {
    case "app.outbox.payload":
      await updateOutbox(sql, row);
      return;
    case "app.inbound_event.raw_body":
      await updateInbound(sql, row);
      return;
    case "auth.two_factor.backup_codes":
      await updateBackupCodes(sql, row);
      return;
    default:
      throw new Error(`reencrypt: target not allowlisted: ${targetKey(target)}`);
  }
}

async function fetchOutbox(
  sql: Sql,
  like: string,
  currentPrefix: string,
  limit: number,
): Promise<EnvelopeRow[]> {
  return sql`
    SELECT id, payload AS ciphertext FROM app.outbox
    WHERE payload LIKE ${like}
      AND payload NOT LIKE ${currentPrefix + "%"}
    ORDER BY id LIMIT ${limit}
  `;
}

async function fetchInbound(
  sql: Sql,
  like: string,
  currentPrefix: string,
  limit: number,
): Promise<EnvelopeRow[]> {
  return sql`
    SELECT id, raw_body AS ciphertext FROM app.inbound_event
    WHERE raw_body LIKE ${like}
      AND raw_body NOT LIKE ${currentPrefix + "%"}
    ORDER BY id LIMIT ${limit}
  `;
}

async function fetchBackupCodes(
  sql: Sql,
  like: string,
  currentPrefix: string,
  limit: number,
): Promise<EnvelopeRow[]> {
  return sql`
    SELECT user_id AS id, backup_codes AS ciphertext FROM auth.two_factor
    WHERE backup_codes LIKE ${like}
      AND backup_codes NOT LIKE ${currentPrefix + "%"}
    ORDER BY user_id LIMIT ${limit}
  `;
}

async function updateOutbox(sql: Sql, row: UpdateRow): Promise<void> {
  await sql`
    UPDATE app.outbox SET payload = ${row.next}
    WHERE id = ${row.id}::uuid AND payload = ${row.ciphertext}
  `;
}

async function updateInbound(sql: Sql, row: UpdateRow): Promise<void> {
  await sql`
    UPDATE app.inbound_event SET raw_body = ${row.next}
    WHERE id = ${row.id}::uuid AND raw_body = ${row.ciphertext}
  `;
}

async function updateBackupCodes(sql: Sql, row: UpdateRow): Promise<void> {
  await sql`
    UPDATE auth.two_factor SET backup_codes = ${row.next}
    WHERE user_id = ${row.id}::uuid AND backup_codes = ${row.ciphertext}
  `;
}
