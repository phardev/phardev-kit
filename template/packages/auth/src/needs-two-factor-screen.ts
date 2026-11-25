/**
 * Soft-auth routing helper — role requires 2FA and session is not yet complete.
 * Same role + 2FA path as getVerifiedSession; never trusts client flags (F-02).
 * Not a public package export — only via createAuth().needsTwoFactorScreen (#90).
 */
import type { AuthKitConfig } from "./auth-config.ts";
import type { AuthDb } from "./create-auth-db.ts";
import { loadMembership } from "./load-member.ts";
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

export async function needsTwoFactorScreen(
  auth: SessionApi,
  authDb: AuthDb,
  headers: Headers,
  kit: AuthKitConfig,
): Promise<boolean> {
  const result = await auth.api.getSession({ headers });
  if (!result) return false;

  const orgId = result.session.activeOrganizationId;
  if (!orgId) return false;

  const membership = await loadMembership(authDb, result.user.id, orgId);
  if (!membership) return false;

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
    if (err instanceof SessionRoleUnresolvedError) return false;
    throw err;
  }

  if (!kit.rolesRequiring2fa.includes(role)) return false;
  if (result.user.twoFactorEnabled !== true) return true;
  if (!result.session.twoFactorVerifiedAt) return true;
  return false;
}
