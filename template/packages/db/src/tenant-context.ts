import { z } from "zod";
import { getAppRoles, isAppRole } from "./roles.ts";

const orgIdSchema = z.uuid();
const userIdSchema = z.uuid();

export class TenantContextError extends Error {
  readonly code = "TENANT_CONTEXT_INVALID";
  constructor(message: string) {
    super(message);
    this.name = "TenantContextError";
  }
}

/**
 * Session fields used to bind GUCs (structural — `VerifiedSession` fits).
 * Only a verified session path should call `withTenantFromSession`.
 */
export type TenantSessionFields = {
  readonly userId: string;
  readonly orgId: string;
  readonly role: string;
};

/**
 * Validate orgId + role before any database round-trip.
 * @throws {TenantContextError}
 */
export function assertTenantContext(orgId: string, role: string): void {
  const parsed = orgIdSchema.safeParse(orgId);
  if (!parsed.success) {
    throw new TenantContextError(
      "withTenant: orgId must be a valid UUID (rejected before any database query)",
    );
  }
  const roles = getAppRoles();
  if (!isAppRole(role)) {
    throw new TenantContextError(
      `withTenant: role must be one of: ${roles.join(", ")} (rejected before any database query)`,
    );
  }
}

/**
 * Validate session fields (org + role + user) before any query.
 * @throws {TenantContextError}
 */
export function assertTenantSession(session: TenantSessionFields): void {
  assertTenantContext(session.orgId, session.role);
  const userParsed = userIdSchema.safeParse(session.userId);
  if (!userParsed.success) {
    throw new TenantContextError(
      "withTenantFromSession: userId must be a valid UUID (rejected before any database query)",
    );
  }
}
