import { v7 as uuidv7 } from "uuid";
import type { Sql } from "../client.ts";
import {
  parseAuditMeta,
  parseAuditResource,
  type AuditEntry,
} from "./meta.ts";

export type AuditWriter = {
  write(entry: AuditEntry): Promise<void>;
};

/**
 * Append-only INSERT into audit.audit_log.
 * Call outside the business transaction so denied/error survive rollback.
 */
export function createAuditWriter(db: Sql): AuditWriter {
  return {
    async write(entry) {
      const meta = parseAuditMeta(entry.meta ?? {});
      const resource = parseAuditResource(entry.resource);
      const id = uuidv7();
      await db`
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
          ${db.json(meta)}
        )
      `;
    },
  };
}
