import type { VerifiedSession } from "@repo/core";
import type { AuthKitConfig } from "./auth-config.ts";
import type { AuthDb } from "./create-auth-db.ts";
import {
  loadAuthSessionContext,
  type SessionApi,
} from "./load-auth-session-context.ts";
import { logSessionRoleUnresolved } from "./log-session-role-unresolved.ts";
import { mintVerifiedSession } from "./mint-session.ts";
import type { AuthEventSink } from "./ports.ts";

export type { SessionApi };

/**
 * Produce VerifiedSession from request headers.
 * Role + org reloaded from DB. 2FA state never taken from the client.
 * Not exported from package index — only via createAuth().getVerifiedSession.
 */
export async function getVerifiedSession(
  auth: SessionApi,
  authDb: AuthDb,
  headers: Headers,
  kit: AuthKitConfig,
  events: AuthEventSink,
): Promise<VerifiedSession | null> {
  const ctx = await loadAuthSessionContext(auth, authDb, headers, kit);
  if (!ctx) return null;
  if (ctx.status === "unresolved") {
    await logSessionRoleUnresolved(events, ctx.userId, ctx.orgId);
    return null;
  }

  if (kit.rolesRequiring2fa.includes(ctx.role)) {
    if (!ctx.twoFactorEnabled) return null;
    if (!ctx.twoFactorVerifiedAt) return null;
  }

  return mintVerifiedSession({
    userId: ctx.userId,
    orgId: ctx.orgId,
    role: ctx.role,
  });
}
