import assert from "node:assert/strict";
import { test } from "node:test";
import { whitelistInboundHeaders } from "../../template/packages/integrations/src/inbound/headers.ts";

test("whitelist drops Authorization, Cookie, and unknown headers", () => {
  const out = whitelistInboundHeaders({
    Authorization: "Bearer secret-token",
    Cookie: "session=abc",
    "X-Signature": "sha256=abc",
    "X-Event-Id": "evt-1",
    "X-Timestamp": "1710000000",
    "X-Custom-Leak": "should-drop",
  });
  assert.deepEqual(out, {
    "x-signature": "sha256=abc",
    "x-event-id": "evt-1",
    "x-timestamp": "1710000000",
  });
  assert.equal(out.authorization, undefined);
  assert.equal(out.cookie, undefined);
});
