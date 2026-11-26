/**
 * Soft-auth routing helper — role requires 2FA and session is not yet complete.
 * Same role + 2FA path as getVerifiedSession; never trusts client flags (F-02).
 * Not a public package export — only via createAuth().needsTwoFactorScreen (#90).
 */
import type { AuthKitConfig } from "./auth-config.ts";
import type { AuthDb } from "./create-auth-db.ts";
import {
  loadAuthSessionContext,
  type SessionApi,
} from "./load-auth-session-context.ts";

export type { SessionApi };

export async function needsTwoFactorScreen(
  auth: SessionApi,
  authDb: AuthDb,
  headers: Headers,
  kit: AuthKitConfig,
): Promise<boolean> {
  const ctx = await loadAuthSessionContext(auth, authDb, headers, kit);
  if (!ctx || ctx.status === "unresolved") return false;
  if (!kit.rolesRequiring2fa.includes(ctx.role)) return false;
  if (!ctx.twoFactorEnabled) return true;
  if (!ctx.twoFactorVerifiedAt) return true;
  return false;
}
