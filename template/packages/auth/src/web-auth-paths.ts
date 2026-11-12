/**
 * Allowlist of Better Auth paths exposed via apps/web `/api/auth/*`.
 * Everything else → 404 at the web mount (defense in depth, ADR-0006).
 */
export const WEB_AUTH_EXACT_PATHS = [
  "/sign-in/email",
  "/sign-out",
  "/get-session",
  "/request-password-reset",
  "/reset-password",
  "/verify-email",
  "/send-verification-email",
  "/organization/accept-invitation",
  "/organization/set-active",
] as const;

const AUTH_MOUNT = "/api/auth";

/** Normalize request URL to Better Auth's internal path (`/sign-in/email`, …). */
export function webAuthRelativePath(requestUrl: string): string {
  const { pathname } = new URL(requestUrl);
  if (pathname === AUTH_MOUNT || pathname === `${AUTH_MOUNT}/`) return "/";
  if (pathname.startsWith(`${AUTH_MOUNT}/`)) {
    return `/${pathname.slice(AUTH_MOUNT.length + 1)}`;
  }
  return pathname.startsWith("/") ? pathname : `/${pathname}`;
}

export function isAllowedWebAuthPath(path: string): boolean {
  const normalized = (path.split("?")[0] ?? path).replace(/\/$/, "") || "/";
  if ((WEB_AUTH_EXACT_PATHS as readonly string[]).includes(normalized)) {
    return true;
  }
  // 2FA surface + reset-password/:token callback page
  if (normalized.startsWith("/two-factor/")) return true;
  if (normalized.startsWith("/reset-password/")) return true;
  return false;
}
