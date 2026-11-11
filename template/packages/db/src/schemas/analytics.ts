import { pgSchema } from "drizzle-orm/pg-core";

/**
 * Star-schema analytics (ADR-0005).
 * app is SELECT-only; dedicated writer role deferred to Lot 6.
 */
export const analyticsSchema = pgSchema("analytics");
