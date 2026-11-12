import type { VerifiedSession } from "@repo/core";
import type { AuthKitConfig } from "./auth-config.ts";
import type { AuthDb } from "./create-auth-db.ts";
import { loadMembership } from "./load-member.ts";
import { mintVerifiedSession } from "./mint-session.ts";

type SessionApi = {
  api: {
    getSession: (opts: {
      headers: Headers;
    }) => Promise<{
      user: { id: string; twoFactorEnabled?: boolean };
      session: {
        activeOrganizationId?: string | null;
        twoFactorVerifiedAt?: Date | string | null;
      };
    } | null>;
  };
};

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
): Promise<VerifiedSession | null> {
  const result = await auth.api.getSession({ headers });
  if (!result) return null;

  const orgId = result.session.activeOrganizationId;
  if (!orgId) return null;

  const membership = await loadMembership(authDb, result.user.id, orgId);
  if (!membership) return null;

  const role = kit.mapOrgRole[membership.role] ?? membership.role;
  if (kit.rolesRequiring2fa.includes(role)) {
    if (result.user.twoFactorEnabled !== true) return null;
    if (!result.session.twoFactorVerifiedAt) return null;
  }

  return mintVerifiedSession({
    userId: result.user.id,
    orgId,
    role,
  });
}
