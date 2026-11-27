import { hasSessionCookie } from "@repo/auth";
import { type NextRequest, NextResponse } from "next/server";
import { comfortRedirectsEnabled } from "./env.ts";
import {
  isSoftAuthLoginPath,
  shouldComfortRedirectLoginToDemo,
  shouldComfortRedirectProtectedToLogin,
} from "./proxy-comfort-policy.ts";

/** Absolute URL from WEB_APP_URL (Better Auth base) when set. */
function absolutePath(path: string, request: NextRequest): URL {
  const base = process.env.WEB_APP_URL;
  return base ? new URL(path, base) : new URL(path, request.url);
}

export type ComfortRedirect = NextResponse | null;

/**
 * Comfort only: /demo without cookie → /login.
 * Never bounce /login or /login/two-factor on cookie alone (#90 / F-01) —
 * RSC decides via needsTwoFactorScreen + getVerifiedSession.
 */
export function comfortRedirect(
  request: NextRequest,
  csp: string,
): ComfortRedirect {
  if (!comfortRedirectsEnabled()) return null;

  const path = request.nextUrl.pathname;
  const hasCookie = hasSessionCookie(request);

  // Soft-auth login paths: policy is permanently off (always false).
  if (isSoftAuthLoginPath(path)) {
    if (shouldComfortRedirectLoginToDemo(path, hasCookie)) {
      const demo = absolutePath("/demo", request);
      const redirect = NextResponse.redirect(demo);
      redirect.headers.set("Content-Security-Policy", csp);
      return redirect;
    }
    return null;
  }

  if (shouldComfortRedirectProtectedToLogin(path, hasCookie)) {
    const login = absolutePath("/login", request);
    login.searchParams.set("next", path);
    const redirect = NextResponse.redirect(login);
    redirect.headers.set("Content-Security-Policy", csp);
    return redirect;
  }

  return null;
}
