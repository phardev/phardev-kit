/**
 * Strict CSP builder (F-06 / PA-SEC-07).
 * No 'unsafe-inline' on script-src.
 * style-src-attr 'unsafe-inline' — Radix overlays (ADR-0029).
 * 'unsafe-eval' on script-src ONLY in next dev (build mode), never in
 * next build / next start — Next inlines NODE_ENV at compile time (ADR-0029).
 */

export type BuildCspOptions = {
  /**
   * When true, append 'unsafe-eval' to script-src (React Refresh in next dev).
   * Call sites must pass the **build-mode** flag (`process.env.NODE_ENV ===
   * "development"` in proxy), not a runtime override after `next build`.
   */
  scriptUnsafeEval?: boolean;
};

/**
 * Build-mode detection for proxy — Next replaces NODE_ENV at compile time.
 * `next build` → always false in the emitted bundle (shell NODE_ENV ignored).
 * `next dev` → true.
 */
export function isNextDevBuild(): boolean {
  return process.env.NODE_ENV === "development";
}

export function buildCspHeader(
  nonce: string,
  options: BuildCspOptions = {},
): string {
  const scriptUnsafeEval = options.scriptUnsafeEval === true;
  const scriptSrc = scriptUnsafeEval
    ? `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'unsafe-eval'`
    : `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`;

  const directives = [
    "default-src 'self'",
    scriptSrc,
    `style-src 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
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
  if (/script-src[^;]*unsafe-eval/.test(csp)) {
    throw new Error("CSP script-src must not allow unsafe-eval");
  }
  if (/script-src[^;]*unsafe-inline/.test(csp)) {
    throw new Error("CSP script-src must not allow unsafe-inline");
  }
}
