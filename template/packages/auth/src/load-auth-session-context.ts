/**
 * Shared session → membership → role path for getVerifiedSession and
 * needsTwoFactorScreen (no duplicated role/2FA gating).
 */
import type { AuthKitConfig } from "./auth-config.ts";
import type { AuthDb } from "./create-auth-db.ts";
import { loadMembership } from "./load-member.ts";
import { createReadRoleColumn } from "./read-session-role-column.ts";
import { resolveFinalSessionRole } from "./resolve-session-role.ts";
import { SessionRoleUnresolvedError } from "./session-role-errors.ts";

export type SessionApi = {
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

export type AuthSessionContext =
  | {
      status: "ok";
      userId: string;
      orgId: string;
      role: string;
      twoFactorEnabled: boolean;
      twoFactorVerifiedAt: Date | string | null | undefined;
    }
  | {
      status: "unresolved";
      userId: string;
      orgId: string;
    };

/**
 * null = no session / no org / no membership.
 * unresolved = resolveSessionRole failed closed.
 */
export async function loadAuthSessionContext(
  auth: SessionApi,
  authDb: AuthDb,
  headers: Headers,
  kit: AuthKitConfig,
): Promise<AuthSessionContext | null> {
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

  try {
    const role = await resolveFinalSessionRole({
      kit,
      userId: result.user.id,
      orgId,
      membershipRole: membership.role,
      mappedOrgRole,
      readRoleColumn: boundRead,
    });
    return {
      status: "ok",
      userId: result.user.id,
      orgId,
      role,
      twoFactorEnabled: result.user.twoFactorEnabled === true,
      twoFactorVerifiedAt: result.session.twoFactorVerifiedAt,
    };
  } catch (err) {
    if (err instanceof SessionRoleUnresolvedError) {
      return {
        status: "unresolved",
        userId: result.user.id,
        orgId,
      };
    }
    throw err;
  }
}
