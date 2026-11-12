import { timestamp, uuid } from "drizzle-orm/pg-core";
import { v7 as uuidv7 } from "uuid";
import { classify } from "./classification.ts";
import { markPkUuidV7, setNullableReason } from "./meta.ts";
import { organization } from "./schemas/auth-organization.ts";

/**
 * Registers a non-empty justification for a nullable column (ADR-0005).
 * Use on a column builder **without** `.notNull()`.
 *
 * @example
 * name: nullable("display name optional until onboarding")(classify.interne(text("name"))),
 */
export function nullable(reason: string) {
  const trimmed = reason.trim();
  if (!trimmed) {
    throw new Error('nullable("reason") requires a non-empty reason');
  }
  return <T extends object>(column: T): T => {
    setNullableReason(column, trimmed);
    return column;
  };
}

/** UUID v7 primary key (ADR-0005). */
export function pkUuidV7(name = "id") {
  const column = classify.interne(
    uuid(name)
      .primaryKey()
      .$defaultFn(() => uuidv7())
      .notNull(),
  );
  markPkUuidV7(column);
  return column;
}

/** Tenant key — FK to auth.organization (ADR-0005 / Lot 4c). */
export function orgId(name = "org_id") {
  return classify.interne(
    uuid(name)
      .notNull()
      .references(() => organization.id, { onDelete: "restrict" }),
  );
}

/** created_at / updated_at as timestamptz (ADR-0005). */
export function timestamps() {
  return {
    createdAt: classify.interne(
      timestamp("created_at", { withTimezone: true, mode: "date" })
        .notNull()
        .defaultNow(),
    ),
    updatedAt: classify.interne(
      timestamp("updated_at", { withTimezone: true, mode: "date" })
        .notNull()
        .defaultNow()
        .$onUpdate(() => new Date()),
    ),
  };
}
