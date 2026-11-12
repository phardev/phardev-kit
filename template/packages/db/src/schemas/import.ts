import { pgSchema } from "drizzle-orm/pg-core";

/** Raw imports before validation (ADR-0005). */
export const importSchema = pgSchema("import");
