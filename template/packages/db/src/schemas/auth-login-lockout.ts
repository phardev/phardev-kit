import { integer, text, timestamp } from "drizzle-orm/pg-core";
import { classify } from "../classification.ts";
import { nullable, pkUuidV7 } from "../columns.ts";
import { defineSchemaTable } from "../define-table.ts";
import { authSchema } from "./auth.ts";

/** Kit login lockout — HMAC fingerprint key (no plaintext email — #97). */
export const loginLockout = defineSchemaTable(authSchema, "login_lockout", {
  id: pkUuidV7(),
  subjectFingerprint: classify.interne(
    text("subject_fingerprint").notNull().unique(),
  ),
  failureCount: classify.interne(
    integer("failure_count").notNull().default(0),
  ),
  lockedUntil: nullable("lockout window end")(
    classify.interne(
      timestamp("locked_until", { withTimezone: true, mode: "date" }),
    ),
  ),
  updatedAt: classify.interne(
    timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date()),
  ),
});
