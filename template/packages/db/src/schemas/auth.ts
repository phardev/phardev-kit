import { pgSchema } from "drizzle-orm/pg-core";

/** Auth secrets + identity — owned by auth_svc (ADR-0005 Historique / Lot 4c). */
export const authSchema = pgSchema("auth");
