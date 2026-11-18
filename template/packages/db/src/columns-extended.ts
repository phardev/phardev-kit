/**
 * Extended column helpers (ADR-0005 / issue #15): money, float, hashed tokens, indexes.
 */
import { integer, numeric, text } from "drizzle-orm/pg-core";
import { classify } from "./classification.ts";
import {
  markHashedToken,
  markMoney,
  setFloatReason,
  setIndexJustification,
} from "./meta.ts";

/**
 * Monetary amount: integer cents or numeric — never float.
 * @example amount: money("amount_cents")
 */
export function money(name: string, kind: "cents" | "numeric" = "cents") {
  const column =
    kind === "cents"
      ? classify.interne(integer(name).notNull())
      : classify.interne(numeric(name).notNull());
  markMoney(column, kind);
  return column;
}

/** Allow float/real/double with an explicit reason (same pattern as nullable). */
export function allowFloat(reason: string) {
  const trimmed = reason.trim();
  if (!trimmed) {
    throw new Error('allowFloat("reason") requires a non-empty reason');
  }
  return <T extends object>(column: T): T => {
    setFloatReason(column, trimmed);
    return column;
  };
}

/**
 * Hashed token for app schemas (reset, invitation, …).
 * Pair with expires_at / `<name>_expires_at`. Auth schema is BA-managed.
 */
export function hashedToken(name: string) {
  const column = classify.sensible(text(name).notNull());
  markHashedToken(column);
  return column;
}

/**
 * Attach a query justification to a Drizzle index.
 * @example justifiedIndex("list by org")(index("docs_org_idx").on(t.org_id))
 */
export function justifiedIndex(reason: string) {
  const trimmed = reason.trim();
  if (!trimmed) {
    throw new Error('justifiedIndex("reason") requires a non-empty reason');
  }
  return <T extends object>(index: T): T => {
    setIndexJustification(index, trimmed);
    return index;
  };
}
