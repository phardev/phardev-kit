import { z } from "zod";
import { getAppRoles, isAppRole } from "./roles.ts";
import type { VerifiedSession } from "./verified-session.ts";

const orgIdSchema = z.uuid();
const userIdSchema = z.uuid();

/** Reserved app role — only `withAdminRole` may bind `app.role=admin` (#91 / 017). */
export const ADMIN_APP_ROLE = "admin" as const;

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
 * Rejects reserved `admin` — use `withAdminRole` (#91 / 017).
 * @throws {TenantContextError}
 */
export function assertTenantContext(orgId: string, role: string): void {
  const parsed = orgIdSchema.safeParse(orgId);
  if (!parsed.success) {
    throw new TenantContextError(
      "withTenant: orgId must be a valid UUID (rejected before any database query)",
    );
  }
  if (role === ADMIN_APP_ROLE) {
    throw new TenantContextError(
      'withTenant: role "admin" is reserved — use withAdminRole (rejected before any database query)',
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
 * Rejects reserved `admin` — use `withAdminRole` (#91 / 017).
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

/**
 * Validate branded session for `withAdminRole` before any query.
 * Requires `session.role === "admin"` and `admin` in `kit.config` `appRoles`.
 * @throws {TenantContextError}
 */
export function assertAdminRoleSession(session: VerifiedSession): void {
  const orgParsed = orgIdSchema.safeParse(session.orgId);
  if (!orgParsed.success) {
    throw new TenantContextError(
      "withAdminRole: orgId must be a valid UUID (rejected before any database query)",
    );
  }
  const userParsed = userIdSchema.safeParse(session.userId);
  if (!userParsed.success) {
    throw new TenantContextError(
      "withAdminRole: userId must be a valid UUID (rejected before any database query)",
    );
  }
  if (session.role !== ADMIN_APP_ROLE) {
    throw new TenantContextError(
      'withAdminRole: session.role must be "admin" (rejected before any database query)',
    );
  }
  if (!isAppRole(ADMIN_APP_ROLE)) {
    throw new TenantContextError(
      'withAdminRole: "admin" must be listed in kit.config appRoles (rejected before any database query)',
    );
  }
}
