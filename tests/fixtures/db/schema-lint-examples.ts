/**
 * Example tables for schema-linter tests (kit fixtures only).
 */
import {
  doublePrecision,
  index,
  integer,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { classify } from "../../../template/packages/db/src/classification.ts";
import {
  allowFloat,
  hashedToken,
  justifiedIndex,
  money,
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
import { organization } from "../../../template/packages/db/src/schemas/auth-organization.ts";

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

/** org_id without FK — must fail fk-required (exception removed in Lot 4c). */
export const missingFk = defineTable("missing_fk", {
  id: pkUuidV7(),
  org_id: classify.interne(uuid("org_id").notNull()),
  ...timestamps(),
});

/** orgId() helper wires FK to auth.organization. */
export const orgIdHelperOk = defineTable("org_id_helper_ok", {
  id: pkUuidV7(),
  org_id: orgId(),
  ...timestamps(),
});

/** Non-org *_id without FK — must still fail fk-required. */
export const missingFkOtherId = defineTable("missing_fk_other", {
  id: pkUuidV7(),
  other_id: classify.interne(uuid("other_id").notNull()),
});

export const fkNoOnDelete = defineTable("fk_no_delete", {
  id: pkUuidV7(),
  // FK present without ON DELETE — still checked even for org_id
  org_id: classify.interne(
    uuid("org_id").notNull().references(() => orgsOk.id as never),
  ),
  ...timestamps(),
});

export const missingClass = defineTable("missing_class", {
  id: uuid("id").primaryKey().notNull(),
});

/** defineTable with a non-pkUuidV7 primary key. */
export const pkNotUuidV7 = defineTable("pk_not_v7", {
  id: classify.interne(uuid("id").primaryKey().notNull()),
  label: classify.interne(text("label").notNull()),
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

/** Tenant via FK to auth.organization under alternate column name — missing RLS. */
export const tenantByOrganizationIdNoRls = defineTable("tenant_by_org_col", {
  id: pkUuidV7(),
  organization_id: classify.interne(
    uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "restrict" }),
  ),
  ...timestamps(),
});

/** Tenant via organization_id FK — fully compliant. */
export const tenantByOrganizationIdOk = requireForceRls(
  defineTable(
    "tenant_by_org_ok",
    {
      id: pkUuidV7(),
      organization_id: classify.interne(
        uuid("organization_id")
          .notNull()
          .references(() => organization.id, { onDelete: "restrict" }),
      ),
      title: classify.interne(text("title").notNull()),
      ...timestamps(),
    },
    () => [tenantIsolationPolicy()],
  ).enableRLS(),
);

/** money() cents — compliant. */
export const moneyOk = defineTable("money_ok", {
  id: pkUuidV7(),
  amount_cents: money("amount_cents"),
});

/** Float amount without money()/allowFloat — fail. */
export const moneyFloatBad = defineTable("money_float_bad", {
  id: pkUuidV7(),
  amount: classify.interne(doublePrecision("amount").notNull()),
});

/** real/double with allowFloat — ok. */
export const floatJustifiedOk = defineTable("float_ok", {
  id: pkUuidV7(),
  score: allowFloat("ml embedding distance")(
    classify.interne(doublePrecision("score").notNull()),
  ),
});

/** hashedToken without expiry — fail. */
export const tokenNoExpiry = defineTable("token_no_expiry", {
  id: pkUuidV7(),
  reset_token: hashedToken("reset_token"),
});

/** hashedToken + expires_at — ok. */
export const tokenOk = defineTable("token_ok", {
  id: pkUuidV7(),
  reset_token: hashedToken("reset_token"),
  expires_at: classify.interne(
    timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
  ),
});

/** Index without justification — fail. */
export const indexUnjustified = defineTable(
  "index_bad",
  {
    id: pkUuidV7(),
    code: classify.interne(text("code").notNull()),
  },
  (t) => [index("index_bad_code_idx").on(t.code)],
);

/** Index with justification — ok. */
export const indexOk = defineTable(
  "index_ok",
  {
    id: pkUuidV7(),
    code: classify.interne(text("code").notNull()),
  },
  (t) => [
    justifiedIndex("lookup by code")(index("index_ok_code_idx").on(t.code)),
  ],
);
