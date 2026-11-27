import { text, timestamp, uuid } from "drizzle-orm/pg-core";
import { classify } from "../classification.ts";
import { nullable, pkUuidV7, timestamps } from "../columns.ts";
import { defineSchemaTable } from "../define-table.ts";
import { authSchema } from "./auth.ts";
import { organization } from "./auth-organization.ts";
import { user } from "./auth-user.ts";

export const session = defineSchemaTable(authSchema, "session", {
  id: pkUuidV7(),
  expiresAt: classify.interne(
    timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
  ),
  token: classify.sensible(text("token").notNull().unique()),
  ...timestamps(),
  ipAddress: nullable("client IP when known")(
    classify.personnel(text("ip_address")),
  ),
  userAgent: nullable("client UA when known")(
    classify.personnel(text("user_agent")),
  ),
  userId: classify.interne(
    uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  ),
  activeOrganizationId: nullable("no active org until selected")(
    classify.interne(
      uuid("active_organization_id").references(() => organization.id, {
        onDelete: "set null",
      }),
    ),
  ),
  twoFactorVerifiedAt: nullable("set only after server 2FA challenge")(
    classify.interne(
      timestamp("two_factor_verified_at", {
        withTimezone: true,
        mode: "date",
      }),
    ),
  ),
});
