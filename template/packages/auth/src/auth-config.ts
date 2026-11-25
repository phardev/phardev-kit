/** Defaults and kit.config auth extension shape (KIT-0020). */

import type { SessionRoleSource } from "@repo/db";
import type { ResolveSessionRoleCtx } from "./resolve-session-role.ts";

export const DEFAULT_SESSION_MAX_AGE_SECONDS = 60 * 60 * 8;
export const DEFAULT_SESSION_IDLE_SECONDS = 60 * 30;
export const DEFAULT_VERIFICATION_EXPIRES_SECONDS = 60 * 30;
export const DEFAULT_MAX_LOGIN_FAILURES = 5;
export const DEFAULT_LOCKOUT_SECONDS = 900;
export const DEFAULT_INVITATION_EXPIRES_SECONDS = 60 * 60 * 48;
export const DEFAULT_TWO_FACTOR_MAX_FAILED = 10;

export type AuthKitConfig = {
  allowPublicSignUp: boolean;
  sessionMaxAgeSeconds: number;
  sessionIdleTimeoutSeconds: number;
  rolesRequiring2fa: readonly string[];
  /** When false (default), trust-device cannot skip 2FA for gated roles. */
  allowTrustedDevice: boolean;
  mapOrgRole: Readonly<Record<string, string>>;
  maxLoginFailures: number;
  lockoutDurationSeconds: number;
  verificationExpiresSeconds: number;
  invitationExpiresSeconds: number;
  twoFactorMaxFailedAttempts: number;
  /**
   * TOTP issuer label shown in authenticator apps (#89 / kit-proposal 015).
   * Product name — not a secret. Default "phardev".
   */
  totpIssuer: string;
  /**
   * Optional: schema.table.column (key = org_id) for session role from DB.
   * Grants SELECT(org_id, column) to auth_svc — see sessionRoleSourceGrantSql.
   */
  sessionRoleSource?: SessionRoleSource;
  /**
   * Optional: derive app role after membership, before mint (server only).
   * Requires sessionRoleSource. Fail-closed → SESSION_ROLE_UNRESOLVED.
   */
  resolveSessionRole?: (
    ctx: ResolveSessionRoleCtx,
  ) => Promise<string | undefined> | string | undefined;
};

export const defaultAuthKitConfig: AuthKitConfig = {
  allowPublicSignUp: false,
  sessionMaxAgeSeconds: DEFAULT_SESSION_MAX_AGE_SECONDS,
  sessionIdleTimeoutSeconds: DEFAULT_SESSION_IDLE_SECONDS,
  rolesRequiring2fa: ["admin"],
  allowTrustedDevice: false,
  mapOrgRole: {
    owner: "admin",
    admin: "admin",
    member: "member",
  },
  maxLoginFailures: DEFAULT_MAX_LOGIN_FAILURES,
  lockoutDurationSeconds: DEFAULT_LOCKOUT_SECONDS,
  verificationExpiresSeconds: DEFAULT_VERIFICATION_EXPIRES_SECONDS,
  invitationExpiresSeconds: DEFAULT_INVITATION_EXPIRES_SECONDS,
  twoFactorMaxFailedAttempts: DEFAULT_TWO_FACTOR_MAX_FAILED,
  totpIssuer: "phardev",
};
