import assert from "node:assert/strict";
import { test } from "node:test";
import { comfortRedirectsEnabled } from "../../template/apps/web/src/env.ts";
import {
  isSoftAuthLoginPath,
  shouldComfortRedirectLoginToDemo,
  shouldComfortRedirectProtectedToLogin,
} from "../../template/apps/web/src/proxy-comfort-policy.ts";
import { buildCspHeader } from "../../template/apps/web/src/security/csp.ts";

test("proxy comfort flag is independent of CSP builder", () => {
  assert.equal(comfortRedirectsEnabled({ WEB_COMFORT_REDIRECTS: "0" }), false);
  assert.match(buildCspHeader("test-nonce"), /nonce-test-nonce/);
});

test("proxy does not redirect /login or /login/two-factor on cookie alone", () => {
  assert.equal(isSoftAuthLoginPath("/login"), true);
  assert.equal(isSoftAuthLoginPath("/login/two-factor"), true);
  assert.equal(shouldComfortRedirectLoginToDemo("/login", true), false);
  assert.equal(
    shouldComfortRedirectLoginToDemo("/login/two-factor", true),
    false,
  );
  assert.equal(shouldComfortRedirectLoginToDemo("/login", false), false);
});

test("proxy still comfort-redirects /demo without cookie → /login", () => {
  assert.equal(shouldComfortRedirectProtectedToLogin("/demo", false), true);
  assert.equal(shouldComfortRedirectProtectedToLogin("/demo", true), false);
  assert.equal(shouldComfortRedirectProtectedToLogin("/login", false), false);
});
