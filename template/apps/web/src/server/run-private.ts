import type { PrivateAction, VerifiedSession } from "@repo/core";
import { requireSession, type SessionLoader } from "./require-session.ts";

/**
 * Server-action helper: session check then core action.
 * Never trust layout/proxy for access control (F-01).
 */
export async function runPrivateAction<TOut>(
  action: PrivateAction<TOut, string>,
  rawInput: unknown,
  loadSession: SessionLoader,
): Promise<TOut> {
  const session: VerifiedSession = await requireSession(loadSession);
  return action.run(rawInput, session);
}
