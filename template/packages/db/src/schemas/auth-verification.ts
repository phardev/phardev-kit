import { text, timestamp } from "drizzle-orm/pg-core";
import { classify } from "../classification.ts";
import { pkUuidV7, timestamps } from "../columns.ts";
import { defineSchemaTable } from "../define-table.ts";
import { authSchema } from "./auth.ts";

export const verification = defineSchemaTable(authSchema, "verification", {
  id: pkUuidV7(),
  identifier: classify.sensible(text("identifier").notNull()),
  value: classify.sensible(text("value").notNull()),
  expiresAt: classify.interne(
    timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
  ),
  ...timestamps(),
});
