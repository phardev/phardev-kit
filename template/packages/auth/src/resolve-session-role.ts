import { isAppRole } from "@repo/db";
import type { AuthKitConfig } from "./auth-config.ts";
import { SessionRoleUnresolvedError } from "./session-role-errors.ts";

export type ResolveSessionRoleCtx = {
  userId: string;
  orgId: string;
  membershipRole: string;
  readRoleColumn: () => Promise<string | null>;
};

/**
 * Fail-closed: throw / undefined / role ∉ appRoles → SESSION_ROLE_UNRESOLVED.
 * Without hook → mappedOrgRole (caller).
 */
export async function resolveFinalSessionRole(opts: {
  kit: AuthKitConfig;
  userId: string;
  orgId: string;
  membershipRole: string;
  mappedOrgRole: string;
  readRoleColumn: (() => Promise<string | null>) | null;
}): Promise<string> {
  const hook = opts.kit.resolveSessionRole;
  if (!hook) return opts.mappedOrgRole;

  if (!opts.readRoleColumn) {
    throw new SessionRoleUnresolvedError("SESSION_ROLE_UNRESOLVED");
  }

  let resolved: string | undefined;
  try {
    const out = await hook({
      userId: opts.userId,
      orgId: opts.orgId,
      membershipRole: opts.membershipRole,
      readRoleColumn: opts.readRoleColumn,
    });
    resolved = out === undefined || out === null ? undefined : String(out);
  } catch {
    throw new SessionRoleUnresolvedError("SESSION_ROLE_UNRESOLVED");
  }

  if (resolved === undefined || resolved === "") {
    throw new SessionRoleUnresolvedError("SESSION_ROLE_UNRESOLVED");
  }
  if (!isAppRole(resolved)) {
    throw new SessionRoleUnresolvedError("SESSION_ROLE_UNRESOLVED");
  }
  return resolved;
}
