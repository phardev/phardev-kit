import { pgSchema } from "drizzle-orm/pg-core";

/** External referentials — read-only for app (ADR-0005). */
export const refSchema = pgSchema("ref");
