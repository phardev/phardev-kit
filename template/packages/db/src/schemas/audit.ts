import { pgSchema } from "drizzle-orm/pg-core";

/** Append-only audit journal (ADR-0008). */
export const auditSchema = pgSchema("audit");
