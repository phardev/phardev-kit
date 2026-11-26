/**
 * Comfort-redirect policy (no Next imports — unit-testable).
 * Soft-auth login paths are never bounced on cookie alone (#90 / F-01).
 */

/** /login and /login/* — RSC decides; proxy must not redirect on cookie. */
export function isSoftAuthLoginPath(path: string): boolean {
  return path === "/login" || path.startsWith("/login/");
}

/** /demo without cookie → send to /login (comfort only). */
export function shouldComfortRedirectProtectedToLogin(
  path: string,
  hasCookie: boolean,
): boolean {
  return path.startsWith("/demo") && !hasCookie;
}

/**
 * Former cookie → /demo bounce for login paths — permanently off.
 * Soft-auth uses needsTwoFactorScreen + getVerifiedSession in RSC.
 */
export function shouldComfortRedirectLoginToDemo(
  path: string,
  hasCookie: boolean,
): boolean {
  if (!isSoftAuthLoginPath(path)) return false;
  // Cookie alone must never leave /login or /login/two-factor.
  void hasCookie;
  return false;
}
