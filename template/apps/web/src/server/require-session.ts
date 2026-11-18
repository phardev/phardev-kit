import type { VerifiedSession } from "@repo/core";
import { UnauthorizedError } from "./unauthorized.ts";

export type SessionLoader = () => Promise<VerifiedSession | null>;

/**
 * Real access gate (F-01). Call from every server action and protected page.
 * Layouts are not a security barrier.
 */
export async function requireSession(
  load: SessionLoader,
): Promise<VerifiedSession> {
  const session = await load();
  if (!session) throw new UnauthorizedError();
  return session;
}
