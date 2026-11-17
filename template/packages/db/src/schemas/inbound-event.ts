import { index, jsonb, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { classify } from "../classification.ts";
import { justifiedIndex, nullable, pkUuidV7, timestamps } from "../columns.ts";
import { defineSchemaTable } from "../define-table.ts";
import {
  enableForceRls,
  ingestInsertPolicy,
  tenantIsolationPolicy,
  workerAllTenantsPolicy,
} from "../rls.ts";
import { organization } from "./auth-organization.ts";
import { appSchema } from "./app.ts";

/** Raw inbound webhook first (ADR-0022). raw_body = envelope ciphertext. */
export const inboundEvent = enableForceRls(
  defineSchemaTable(
    appSchema,
    "inbound_event",
    {
      id: pkUuidV7(),
      orgId: nullable("resolved after signature / routing")(
        classify.interne(
          uuid("org_id").references(() => organization.id, {
            onDelete: "restrict",
          }),
        ),
      ),
      service: classify.interne(text("service").notNull()),
      externalEventKey: classify.interne(text("external_event_key").notNull()),
      rawBody: classify.sensible(text("raw_body").notNull()),
      headers: classify.interne(jsonb("headers").notNull().default({})),
      status: classify.interne(text("status").notNull().default("received")),
      providerTimestamp: nullable("when provider sends a timestamp")(
        classify.interne(
          timestamp("provider_timestamp", { withTimezone: true, mode: "date" }),
        ),
      ),
      receivedAt: classify.interne(
        timestamp("received_at", { withTimezone: true, mode: "date" })
          .notNull()
          .defaultNow(),
      ),
      processedAt: nullable("set when processing finishes")(
        classify.interne(
          timestamp("processed_at", { withTimezone: true, mode: "date" }),
        ),
      ),
      ...timestamps(),
    },
    (t) => [
      tenantIsolationPolicy(),
      workerAllTenantsPolicy("worker_inbound_all"),
      ingestInsertPolicy("ingest_inbound_insert"),
      unique("inbound_event_service_ext_unique").on(
        t.service,
        t.externalEventKey,
      ),
      justifiedIndex("worker polls inbound by status")(
        index("inbound_event_poll_idx").on(t.status, t.receivedAt),
      ),
      justifiedIndex("list inbound by tenant")(
        index("inbound_event_org_idx").on(t.orgId),
      ),
    ],
  ),
);
