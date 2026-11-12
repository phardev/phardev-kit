import { text, timestamp, uuid } from "drizzle-orm/pg-core";
import { classify } from "../classification.ts";
import { pkUuidV7 } from "../columns.ts";
import { defineSchemaTable } from "../define-table.ts";
import { authSchema } from "./auth.ts";
import { organization } from "./auth-organization.ts";
import { user } from "./auth-user.ts";

export const invitation = defineSchemaTable(authSchema, "invitation", {
  id: pkUuidV7(),
  organizationId: classify.interne(
    uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
  ),
  email: classify.personnel(text("email").notNull()),
  role: classify.interne(text("role").notNull()),
  status: classify.interne(text("status").notNull().default("pending")),
  expiresAt: classify.interne(
    timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
  ),
  inviterId: classify.interne(
    uuid("inviter_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  ),
  createdAt: classify.interne(
    timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  ),
});
