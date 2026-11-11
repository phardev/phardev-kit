import { pgSchema } from "drizzle-orm/pg-core";

/** Transactional domain schema — empty at kit bootstrap (ADR-0005). */
export const appSchema = pgSchema("app");
