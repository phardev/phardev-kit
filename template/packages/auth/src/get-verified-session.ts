import type { VerifiedSession } from "@repo/core";
import type { AuthKitConfig } from "./auth-config.ts";
import type { AuthDb } from "./create-auth-db.ts";
import { loadMembership } from "./load-member.ts";
import { logSessionRoleUnresolved } from "./log-session-role-unresolved.ts";
import { mintVerifiedSession } from "./mint-session.ts";
import type { AuthEventSink } from "./ports.ts";
import { createReadRoleColumn } from "./read-session-role-column.ts";
import { resolveFinalSessionRole } from "./resolve-session-role.ts";
import { SessionRoleUnresolvedError } from "./session-role-errors.ts";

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
  events: AuthEventSink,
): Promise<VerifiedSession | null> {
  const result = await auth.api.getSession({ headers });
  if (!result) return null;

  const orgId = result.session.activeOrganizationId;
  if (!orgId) return null;

  const membership = await loadMembership(authDb, result.user.id, orgId);
  if (!membership) return null;

  const mappedOrgRole = kit.mapOrgRole[membership.role] ?? membership.role;
  const readRoleColumn = kit.sessionRoleSource
    ? createReadRoleColumn(authDb, kit.sessionRoleSource)
    : null;
  const boundRead =
    readRoleColumn == null ? null : () => readRoleColumn(orgId);

  let role: string;
  try {
    role = await resolveFinalSessionRole({
      kit,
      userId: result.user.id,
      orgId,
      membershipRole: membership.role,
      mappedOrgRole,
      readRoleColumn: boundRead,
    });
  } catch (err) {
    if (err instanceof SessionRoleUnresolvedError) {
      await logSessionRoleUnresolved(events, result.user.id, orgId);
      return null;
    }
    throw err;
  }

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
