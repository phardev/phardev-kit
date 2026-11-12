import assert from "node:assert/strict";
import { test } from "node:test";
import { parseAuditMeta } from "../../template/packages/db/src/audit/meta.ts";

test("audit meta allowlist rejects unknown keys and free-form PII fields", () => {
  assert.deepEqual(parseAuditMeta({ errorCode: "Error" }), {
    errorCode: "Error",
  });
  assert.throws(() => parseAuditMeta({ email: "a@b.c" }), /unrecognized|invalid/i);
  assert.throws(
    () => parseAuditMeta({ input: { nir: "x" } }),
    /unrecognized|invalid/i,
  );
});
