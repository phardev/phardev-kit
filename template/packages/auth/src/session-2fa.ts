import { and, eq, isNull, ne } from "drizzle-orm";
import type { AuthDb } from "./create-auth-db.ts";

/** Stamp server-side 2FA success on the session row (not client-writable). */
export async function stampTwoFactorVerified(
  authDb: AuthDb,
  sessionId: string,
): Promise<void> {
  const table = authDb.schema.session;
  await authDb.db
    .update(table)
    .set({ twoFactorVerifiedAt: new Date() })
    .where(eq(table.id, sessionId));
}

/**
 * On 2FA activation / challenge success: drop sibling sessions that never
 * completed a server 2FA challenge (pre-enrollment or password-only).
 */
export async function revokeUnverifiedSessions(
  authDb: AuthDb,
  userId: string,
  keepSessionId: string,
): Promise<void> {
  const table = authDb.schema.session;
  await authDb.db
    .delete(table)
    .where(
      and(
        eq(table.userId, userId),
        ne(table.id, keepSessionId),
        isNull(table.twoFactorVerifiedAt),
      ),
    );
}
