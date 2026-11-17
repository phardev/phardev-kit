import assert from "node:assert/strict";
import { test } from "node:test";
import { sanitizeLastError } from "../../template/packages/integrations/src/last-error.ts";

test("sanitizeLastError keeps code and status, truncates message", () => {
  const stored = sanitizeLastError({
    code: "HTTP_ERROR",
    httpStatus: 400,
    message: `upstream said ${"x".repeat(500)} alice@example.com`,
  });
  assert.match(stored, /^HTTP_ERROR \| 400 \|/);
  assert.ok(stored.length <= 280);
  assert.ok(!stored.includes("x".repeat(300)));
});

test("sanitizeLastError strips control characters", () => {
  const stored = sanitizeLastError({
    code: "ERR",
    message: "line1\nline2\tok",
  });
  assert.equal(stored.includes("\n"), false);
  assert.equal(stored.includes("\t"), false);
});
