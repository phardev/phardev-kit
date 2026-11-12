import { getSessionCookie } from "better-auth/cookies";

/**
 * Cookie presence only — never a security decision (F-01).
 * Used by apps/web proxy for comfort redirects.
 */
export function hasSessionCookie(request: Request): boolean {
  return getSessionCookie(request) != null;
}
