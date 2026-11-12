import { and, eq } from "drizzle-orm";
import type { AuthDb } from "./create-auth-db.ts";

/** Re-read membership from DB — never trust cookie/client (ADR-0006). */
export async function loadMembership(
  authDb: AuthDb,
  userId: string,
  orgId: string,
): Promise<{ role: string } | null> {
  const rows = await authDb.db
    .select({
      role: authDb.schema.member.role,
    })
    .from(authDb.schema.member)
    .where(
      and(
        eq(authDb.schema.member.userId, userId),
        eq(authDb.schema.member.organizationId, orgId),
      ),
    )
    .limit(1);
  const row = rows[0];
  return row ? { role: row.role } : null;
}
