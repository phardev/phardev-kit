import { authTables } from "@repo/db";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

/**
 * Drizzle client on AUTH_DATABASE_URL (role auth_svc).
 * Separate from packages/db app connection.
 */
export function createAuthDb(authDatabaseUrl: string) {
  const client = postgres(authDatabaseUrl, { max: 4 });
  const db = drizzle(client, { schema: authTables });
  return { client, db, schema: authTables };
}

export type AuthDb = ReturnType<typeof createAuthDb>;
