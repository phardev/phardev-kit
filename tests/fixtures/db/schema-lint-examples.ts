/**
 * Example tables for schema-linter tests (kit fixtures only).
 */
import {
  integer,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { classify } from "../../../template/packages/db/src/classification.ts";
import {
  nullable,
  orgId,
  pkUuidV7,
  timestamps,
} from "../../../template/packages/db/src/columns.ts";
import { defineTable } from "../../../template/packages/db/src/define-table.ts";
import {
  requireForceRls,
  tenantIsolationPolicy,
} from "../../../template/packages/db/src/rls.ts";

/** Raw pgTable — must fail defineTable-required. */
export const rawPgTable = pgTable("raw_pg", {
  id: uuid("id").primaryKey().notNull(),
});

/** Parent for FK examples. */
export const orgsOk = defineTable("orgs", {
  id: pkUuidV7(),
  name: classify.interne(text("name").notNull()),
  ...timestamps(),
});

/** Compliant tenant table. */
export const docsOk = requireForceRls(
  defineTable(
    "docs",
    {
      id: pkUuidV7(),
      org_id: classify.interne(
        uuid("org_id")
          .notNull()
          .references(() => orgsOk.id as never, { onDelete: "cascade" }),
      ),
      title: classify.interne(text("title").notNull()),
      nick: nullable("optional display nick")(classify.interne(text("nick"))),
      ...timestamps(),
    },
    () => [tenantIsolationPolicy()],
  ).enableRLS(),
);

export const missingFk = defineTable("missing_fk", {
  id: pkUuidV7(),
  org_id: orgId(),
  ...timestamps(),
});

export const fkNoOnDelete = defineTable("fk_no_delete", {
  id: pkUuidV7(),
  org_id: classify.interne(
    uuid("org_id").notNull().references(() => orgsOk.id as never),
  ),
  ...timestamps(),
});

export const missingClass = defineTable("missing_class", {
  id: uuid("id").primaryKey().notNull(),
});

export const nullableUnjustified = defineTable("nullable_bad", {
  id: pkUuidV7(),
  note: classify.interne(text("note")),
});

export const smallintQty = defineTable("smallint_qty", {
  id: pkUuidV7(),
  qty: classify.interne(smallint("qty").notNull()),
});

export const timestampNoTz = defineTable("ts_no_tz", {
  id: pkUuidV7(),
  when: classify.interne(timestamp("when").notNull()),
});

export const forbiddenTestTable = defineTable("orders_test", {
  id: pkUuidV7(),
});

export const forbiddenBackupTable = defineTable("backup_orders", {
  id: pkUuidV7(),
});

export const tenantNoRls = defineTable("tenant_no_rls", {
  id: pkUuidV7(),
  org_id: classify.interne(
    uuid("org_id")
      .notNull()
      .references(() => orgsOk.id as never, { onDelete: "restrict" }),
  ),
  ...timestamps(),
});

export const tenantRlsNoForce = defineTable(
  "tenant_rls_no_force",
  {
    id: pkUuidV7(),
    org_id: classify.interne(
      uuid("org_id")
        .notNull()
        .references(() => orgsOk.id as never, { onDelete: "cascade" }),
    ),
    ...timestamps(),
  },
  () => [tenantIsolationPolicy()],
).enableRLS();

export const tenantMissingTimestamps = requireForceRls(
  defineTable(
    "tenant_no_ts",
    {
      id: pkUuidV7(),
      org_id: classify.interne(
        uuid("org_id")
          .notNull()
          .references(() => orgsOk.id as never, { onDelete: "cascade" }),
      ),
      label: classify.interne(text("label").notNull()),
    },
    () => [tenantIsolationPolicy()],
  ).enableRLS(),
);

/** Non-tenant reference-style table — compliant. */
export const refOk = defineTable("ref_codes", {
  id: pkUuidV7(),
  code: classify.public(text("code").notNull()),
  sort: classify.interne(integer("sort").notNull()),
  ...timestamps(),
});
