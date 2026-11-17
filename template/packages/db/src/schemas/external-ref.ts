import { index, text, unique, uuid } from "drizzle-orm/pg-core";
import { classify } from "../classification.ts";
import { justifiedIndex, orgId, pkUuidV7, timestamps } from "../columns.ts";
import { defineSchemaTable } from "../define-table.ts";
import {
  enableForceRls,
  tenantIsolationPolicy,
  workerAllTenantsPolicy,
} from "../rls.ts";
import { appSchema } from "./app.ts";

/** Idempotence map local ↔ ref_externe (ADR-0022). */
export const externalRef = enableForceRls(
  defineSchemaTable(
    appSchema,
    "external_ref",
    {
      id: pkUuidV7(),
      orgId: orgId(),
      service: classify.interne(text("service").notNull()),
      localKind: classify.interne(text("local_kind").notNull()),
      localKey: classify.interne(uuid("local_key").notNull()),
      externalRef: classify.interne(text("external_ref").notNull()),
      ...timestamps(),
    },
    (t) => [
      tenantIsolationPolicy(),
      workerAllTenantsPolicy("worker_external_ref_all"),
      unique("external_ref_ext_unique").on(t.orgId, t.service, t.externalRef),
      unique("external_ref_local_unique").on(
        t.orgId,
        t.service,
        t.localKind,
        t.localKey,
      ),
      justifiedIndex("list external refs by tenant")(
        index("external_ref_org_idx").on(t.orgId),
      ),
    ],
  ),
);
