import { text, timestamp, uuid } from "drizzle-orm/pg-core";
import { classify } from "../classification.ts";
import { pkUuidV7 } from "../columns.ts";
import { defineSchemaTable } from "../define-table.ts";
import { authSchema } from "./auth.ts";
import { organization } from "./auth-organization.ts";
import { user } from "./auth-user.ts";

export const member = defineSchemaTable(authSchema, "member", {
  id: pkUuidV7(),
  organizationId: classify.interne(
    uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
  ),
  userId: classify.interne(
    uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  ),
  role: classify.interne(text("role").notNull().default("member")),
  createdAt: classify.interne(
    timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  ),
});
