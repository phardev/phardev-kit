import assert from "node:assert/strict";
import { test } from "node:test";
import {
  assertStrictScriptCsp,
  buildCspHeader,
} from "../../template/apps/web/src/security/csp.ts";
import {
  requiredSecurityHeaderNames,
  STATIC_SECURITY_HEADERS,
} from "../../template/apps/web/src/security/headers.ts";

test("production CSP script-src uses nonce + strict-dynamic without unsafe-*", () => {
  const csp = buildCspHeader("test-nonce-value", { scriptUnsafeEval: false });
  assert.match(csp, /script-src 'self' 'nonce-test-nonce-value' 'strict-dynamic'/);
  assert.match(csp, /style-src 'self' 'nonce-test-nonce-value'/);
  assert.match(csp, /style-src-attr 'unsafe-inline'/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.doesNotMatch(csp, /script-src[^;]*unsafe-inline/);
  assert.doesNotMatch(csp, /script-src[^;]*unsafe-eval/);
  assert.doesNotMatch(csp, /style-src(?!-attr)[^;]*unsafe-inline/);
  assertStrictScriptCsp(csp);
});

test("development CSP allows unsafe-eval only (never unsafe-inline) on script-src", () => {
  const csp = buildCspHeader("dev-nonce", { scriptUnsafeEval: true });
  assert.match(csp, /script-src[^;]*'unsafe-eval'/);
  assert.doesNotMatch(csp, /script-src[^;]*unsafe-inline/);
  assert.match(csp, /style-src-attr 'unsafe-inline'/);
});

test("assertStrictScriptCsp rejects unsafe script directives", () => {
  assert.throws(() =>
    assertStrictScriptCsp("script-src 'self' 'unsafe-inline'"),
  );
  assert.throws(() =>
    assertStrictScriptCsp("script-src 'self' 'unsafe-eval'"),
  );
});

test("static security headers cover HSTS XCTO Referrer Permissions", () => {
  const keys = STATIC_SECURITY_HEADERS.map((h) => h.key.toLowerCase());
  assert.ok(keys.includes("strict-transport-security"));
  assert.ok(keys.includes("x-content-type-options"));
  assert.ok(keys.includes("referrer-policy"));
  assert.ok(keys.includes("permissions-policy"));
  assert.equal(requiredSecurityHeaderNames().length, 5);
});
