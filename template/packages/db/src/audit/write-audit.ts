import { v7 as uuidv7 } from "uuid";
import type { Sql, TransactionSql } from "../client.ts";
import {
  parseAuditMeta,
  parseAuditResource,
  type AuditEntry,
} from "./meta.ts";

export type AuditWriter = {
  write(entry: AuditEntry): Promise<void>;
};

type AuditSink = Sql | TransactionSql;

/**
 * INSERT into audit.audit_log (throws on failure).
 * Pass the open tenant `tx` for admin allowed audits (same TX as the action).
 */
export async function insertAuditLog(
  tx: AuditSink,
  entry: AuditEntry,
): Promise<void> {
  const meta = parseAuditMeta(entry.meta ?? {});
  const resource = parseAuditResource(entry.resource);
  const id = uuidv7();
  await tx`
    INSERT INTO audit.audit_log (
      id, occurred_at, actor_user_id, actor_org_id,
      action, result, resource, meta
    ) VALUES (
      ${id},
      now(),
      ${entry.actorUserId ?? null},
      ${entry.actorOrgId ?? null},
      ${entry.action},
      ${entry.result},
      ${resource},
      ${tx.json(meta)}
    )
  `;
}

/**
 * Append-only INSERT into audit.audit_log on a fresh connection.
 * Call outside the business transaction so denied/error survive rollback
 * (non-admin paths). Admin allowed audits use `insertAuditLog(tx, …)` inside `begin`.
 */
export function createAuditWriter(db: Sql): AuditWriter {
  return {
    async write(entry) {
      await insertAuditLog(db, entry);
    },
  };
}
