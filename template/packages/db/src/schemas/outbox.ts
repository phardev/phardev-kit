import { index, integer, text, timestamp } from "drizzle-orm/pg-core";
import { classify } from "../classification.ts";
import { justifiedIndex, nullable, orgId, pkUuidV7, timestamps } from "../columns.ts";
import { defineSchemaTable } from "../define-table.ts";
import {
  enableForceRls,
  tenantIsolationPolicy,
  workerAllTenantsPolicy,
} from "../rls.ts";
import { appSchema } from "./app.ts";

/** Transactional outbound queue (ADR-0022). payload = envelope ciphertext. */
export const outbox = enableForceRls(
  defineSchemaTable(
    appSchema,
    "outbox",
    {
      id: pkUuidV7(),
      orgId: orgId(),
      service: classify.interne(text("service").notNull()),
      operation: classify.interne(text("operation").notNull()),
      payload: classify.sensible(text("payload").notNull()),
      status: classify.interne(text("status").notNull().default("pending")),
      attempts: classify.interne(integer("attempts").notNull().default(0)),
      nextAttemptAt: classify.interne(
        timestamp("next_attempt_at", { withTimezone: true, mode: "date" })
          .notNull()
          .defaultNow(),
      ),
      processingUntil: nullable("null when not processing")(
        classify.interne(
          timestamp("processing_until", { withTimezone: true, mode: "date" }),
        ),
      ),
      lastError: nullable("sanitized error code/status only")(
        classify.interne(text("last_error")),
      ),
      ...timestamps(),
    },
    (t) => [
      tenantIsolationPolicy(),
      workerAllTenantsPolicy("worker_outbox_all"),
      justifiedIndex("worker polls pending by next_attempt_at")(
        index("outbox_poll_idx").on(t.status, t.nextAttemptAt),
      ),
      justifiedIndex("list outbox by tenant")(index("outbox_org_idx").on(t.orgId)),
    ],
  ),
);
