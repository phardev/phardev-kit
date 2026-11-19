import { hasSessionCookie } from "@repo/auth";
import { type NextRequest, NextResponse } from "next/server";
import { comfortRedirectsEnabled } from "./env.ts";

/** Absolute URL from WEB_APP_URL (Better Auth base) when set. */
export function absolutePath(path: string, request: NextRequest): URL {
  const base = process.env.WEB_APP_URL;
  return base ? new URL(path, base) : new URL(path, request.url);
}

export type ComfortRedirect = NextResponse | null;

/** Login redirect when demo route has no session; demo redirect when login has session. */
export function comfortRedirect(
  request: NextRequest,
  csp: string,
): ComfortRedirect {
  if (!comfortRedirectsEnabled()) return null;

  const path = request.nextUrl.pathname;
  const isProtected = path.startsWith("/demo");
  const isLogin = path === "/login" || path.startsWith("/login/");

  if (isProtected && !hasSessionCookie(request)) {
    const login = absolutePath("/login", request);
    login.searchParams.set("next", path);
    const redirect = NextResponse.redirect(login);
    redirect.headers.set("Content-Security-Policy", csp);
    return redirect;
  }

  if (isLogin && hasSessionCookie(request)) {
    const redirect = NextResponse.redirect(absolutePath("/demo", request));
    redirect.headers.set("Content-Security-Policy", csp);
    return redirect;
  }

  return null;
}