import { jsonb, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { classify } from "../classification.ts";
import { nullable, pkUuidV7 } from "../columns.ts";
import { defineSchemaTable } from "../define-table.ts";
import { auditSchema } from "./audit.ts";

/** Append-only journal — app INSERT only (ADR-0008). */
export const auditLog = defineSchemaTable(auditSchema, "audit_log", {
  id: pkUuidV7(),
  occurredAt: classify.interne(
    timestamp("occurred_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  ),
  actorUserId: nullable("system or pre-session auth event")(
    classify.interne(uuid("actor_user_id")),
  ),
  actorOrgId: nullable("auth event without org, or system")(
    classify.interne(uuid("actor_org_id")),
  ),
  action: classify.interne(text("action").notNull()),
  result: classify.interne(text("result").notNull()),
  resource: nullable("optional resource label, never a secret value")(
    classify.interne(text("resource")),
  ),
  meta: classify.interne(jsonb("meta").notNull().default({})),
});
