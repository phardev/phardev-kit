import { pgSchema } from "drizzle-orm/pg-core";

/**
 * Star-schema analytics (ADR-0005).
 * app is SELECT-only; writer role is `worker` (Lot 6).
 */
export const analyticsSchema = pgSchema("analytics");
