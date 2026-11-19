import { type NextRequest, NextResponse } from "next/server";
import { comfortRedirect } from "./proxy-comfort.ts";
import { buildCspHeader, isNextDevBuild } from "./security/csp.ts";

function generateNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Buffer.from(bytes).toString("base64");
}

/**
 * Next.js 16 proxy — CSP nonce + comfort redirects only.
 * NEVER validate session / roles / tenant here (F-01 / PA-AUTH-01).
 */
export function proxy(request: NextRequest) {
  const nonce = generateNonce();
  const csp = buildCspHeader(nonce, {
    scriptUnsafeEval: isNextDevBuild(),
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const early = comfortRedirect(request, csp);
  if (early) return early;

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