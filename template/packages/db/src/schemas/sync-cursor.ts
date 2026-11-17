import { text, unique } from "drizzle-orm/pg-core";
import { classify } from "../classification.ts";
import { orgId, pkUuidV7, timestamps } from "../columns.ts";
import { defineSchemaTable } from "../define-table.ts";
import {
  enableForceRls,
  tenantIsolationPolicy,
  workerAllTenantsPolicy,
} from "../rls.ts";
import { appSchema } from "./app.ts";

/** Scheduled sync cursor for services without webhooks (ADR-0022). */
export const syncCursor = enableForceRls(
  defineSchemaTable(
    appSchema,
    "sync_cursor",
    {
      id: pkUuidV7(),
      orgId: orgId(),
      service: classify.interne(text("service").notNull()),
      cursor: classify.interne(text("cursor").notNull()),
      ...timestamps(),
    },
    (t) => [
      unique("sync_cursor_org_service_unique").on(t.orgId, t.service),
      tenantIsolationPolicy(),
      workerAllTenantsPolicy("worker_sync_cursor_all"),
    ],
  ),
);
