/** Defaults and kit.config auth extension shape (KIT-0020). */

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
};
