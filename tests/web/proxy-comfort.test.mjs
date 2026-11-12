import assert from "node:assert/strict";
import { test } from "node:test";
import { buildCspHeader } from "../../template/apps/web/src/security/csp.ts";
import { comfortRedirectsEnabled } from "../../template/apps/web/src/env.ts";

test("proxy comfort flag is independent of CSP builder", () => {
  assert.equal(comfortRedirectsEnabled({ WEB_COMFORT_REDIRECTS: "0" }), false);
  const csp = buildCspHeader("abc");
  assert.match(csp, /nonce-abc/);
});
