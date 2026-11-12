import { boolean, integer, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { classify } from "../classification.ts";
import { nullable, pkUuidV7 } from "../columns.ts";
import { defineSchemaTable } from "../define-table.ts";
import { authSchema } from "./auth.ts";
import { user } from "./auth-user.ts";

export const twoFactor = defineSchemaTable(authSchema, "two_factor", {
  id: pkUuidV7(),
  userId: classify.interne(
    uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  ),
  secret: classify.sensible(text("secret").notNull()),
  backupCodes: classify.sensible(text("backup_codes").notNull()),
  verified: classify.interne(boolean("verified").notNull().default(true)),
  failedVerificationCount: classify.interne(
    integer("failed_verification_count").notNull().default(0),
  ),
  lockedUntil: nullable("lockout window end")(
    classify.interne(
      timestamp("locked_until", { withTimezone: true, mode: "date" }),
    ),
  ),
});
