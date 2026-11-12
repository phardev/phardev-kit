import { bigint, integer, text } from "drizzle-orm/pg-core";
import { classify } from "../classification.ts";
import { pkUuidV7 } from "../columns.ts";
import { defineSchemaTable } from "../define-table.ts";
import { authSchema } from "./auth.ts";

/** Better Auth rateLimit model (storage: database). */
export const rateLimit = defineSchemaTable(authSchema, "rate_limit", {
  id: pkUuidV7(),
  key: classify.interne(text("key").notNull().unique()),
  count: classify.interne(integer("count").notNull()),
  lastRequest: classify.interne(
    bigint("last_request", { mode: "number" }).notNull(),
  ),
});
