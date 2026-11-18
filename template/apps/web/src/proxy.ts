import { hasSessionCookie } from "@repo/auth";
import { type NextRequest, NextResponse } from "next/server";
import { comfortRedirectsEnabled } from "./env.ts";
import { buildCspHeader, isNextDevBuild } from "./security/csp.ts";

function generateNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Buffer.from(bytes).toString("base64");
}

/** Absolute URL from WEB_APP_URL (Better Auth base) when set. */
function absolutePath(path: string, request: NextRequest): URL {
  const base = process.env.WEB_APP_URL;
  return base ? new URL(path, base) : new URL(path, request.url);
}

/**
 * Next.js 16 proxy — CSP nonce + comfort redirects only.
 * NEVER validate session / roles / tenant here (F-01 / PA-AUTH-01).
 */
export function proxy(request: NextRequest) {
  const nonce = generateNonce();
  // Build mode only (ADR-0029): next dev → unsafe-eval; next build/start → never.
  const csp = buildCspHeader(nonce, {
    scriptUnsafeEval: isNextDevBuild(),
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const path = request.nextUrl.pathname;
  const comfort = comfortRedirectsEnabled();
  const isProtected = path.startsWith("/demo");
  const isLogin = path === "/login" || path.startsWith("/login/");

  if (comfort && isProtected && !hasSessionCookie(request)) {
    const login = absolutePath("/login", request);
    login.searchParams.set("next", path);
    const redirect = NextResponse.redirect(login);
    redirect.headers.set("Content-Security-Policy", csp);
    return redirect;
  }

  if (comfort && isLogin && hasSessionCookie(request)) {
    const redirect = NextResponse.redirect(absolutePath("/demo", request));
    redirect.headers.set("Content-Security-Policy", csp);
    return redirect;
  }

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
