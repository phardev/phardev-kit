/**
 * Strict CSP builder (F-06 / PA-SEC-07).
 * No 'unsafe-inline' / 'unsafe-eval' on script-src.
 * style-src-attr 'unsafe-inline' is Partie B only (Radix) — ADR to follow.
 */
export function buildCspHeader(nonce: string): string {
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    `style-src 'self' 'nonce-${nonce}'`,
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ];
  return directives.join("; ");
}

export function assertStrictScriptCsp(csp: string): void {
  if (/\bunsafe-inline\b/.test(csp) && /script-src[^;]*/.test(csp)) {
    const script = csp.match(/script-src[^;]*/)?.[0] ?? "";
    if (script.includes("unsafe-inline") || script.includes("unsafe-eval")) {
      throw new Error("CSP script-src must not allow unsafe-inline/unsafe-eval");
    }
  }
  if (/script-src[^;]*unsafe-eval/.test(csp)) {
    throw new Error("CSP script-src must not allow unsafe-eval");
  }
  if (/script-src[^;]*unsafe-inline/.test(csp)) {
    throw new Error("CSP script-src must not allow unsafe-inline");
  }
}
