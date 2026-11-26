/**
 * Soft-auth routing for /login and /login/two-factor (#90).
 * Decisions use verified session + needsTwoFactorScreen — never cookie-only (F-01).
 */

export type SoftAuthDestination = "login" | "two-factor" | "demo";

export type SoftAuthDeps = {
  needsTwoFactorScreen: (headers: Headers) => Promise<boolean>;
  getVerifiedSession: (headers: Headers) => Promise<unknown | null>;
};

/** /login — form, 2FA challenge, or demo when session is complete. */
export async function resolveLoginDestination(
  deps: SoftAuthDeps,
  headers: Headers,
): Promise<SoftAuthDestination> {
  if (await deps.needsTwoFactorScreen(headers)) return "two-factor";
  if (await deps.getVerifiedSession(headers)) return "demo";
  return "login";
}

/**
 * /login/two-factor — stay for pending 2FA; demo if complete; login if no session.
 */
export async function resolveTwoFactorDestination(
  deps: SoftAuthDeps,
  headers: Headers,
): Promise<SoftAuthDestination> {
  if (await deps.getVerifiedSession(headers)) return "demo";
  if (await deps.needsTwoFactorScreen(headers)) return "two-factor";
  return "login";
}
