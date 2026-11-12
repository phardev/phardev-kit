import { eq } from "drizzle-orm";
import { v7 as uuidv7 } from "uuid";
import type { AuthKitConfig } from "./auth-config.ts";
import type { AuthDb } from "./create-auth-db.ts";

function normEmail(email: string): string {
  return email.trim().toLowerCase();
}

async function findLockout(authDb: AuthDb, email: string) {
  const table = authDb.schema.loginLockout;
  const rows = await authDb.db
    .select()
    .from(table)
    .where(eq(table.email, normEmail(email)))
    .limit(1);
  return rows[0] ?? null;
}

/** True when email is inside an active lockout window. */
export async function isLoginLocked(
  authDb: AuthDb,
  email: string,
): Promise<boolean> {
  const row = await findLockout(authDb, email);
  return !!row?.lockedUntil && row.lockedUntil.getTime() > Date.now();
}

/** Increment failures; lock when threshold reached. Returns whether locked. */
export async function recordLoginFailure(
  authDb: AuthDb,
  email: string,
  kit: AuthKitConfig,
): Promise<boolean> {
  const key = normEmail(email);
  const table = authDb.schema.loginLockout;
  const existing = await findLockout(authDb, email);
  const next = (existing?.failureCount ?? 0) + 1;
  const locked =
    next >= kit.maxLoginFailures
      ? new Date(Date.now() + kit.lockoutDurationSeconds * 1000)
      : null;
  if (existing) {
    await authDb.db
      .update(table)
      .set({
        failureCount: next,
        lockedUntil: locked,
        updatedAt: new Date(),
      })
      .where(eq(table.email, key));
  } else {
    await authDb.db.insert(table).values({
      id: uuidv7(),
      email: key,
      failureCount: next,
      lockedUntil: locked,
      updatedAt: new Date(),
    });
  }
  return locked !== null;
}

/** Clear counter after successful password authentication. */
export async function clearLoginFailures(
  authDb: AuthDb,
  email: string,
): Promise<void> {
  const table = authDb.schema.loginLockout;
  await authDb.db
    .update(table)
    .set({
      failureCount: 0,
      lockedUntil: null,
      updatedAt: new Date(),
    })
    .where(eq(table.email, normEmail(email)));
}
