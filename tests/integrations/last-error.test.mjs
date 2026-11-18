import assert from "node:assert/strict";
import { test } from "node:test";
import {
  sanitizeLastError,
  mapToSafeOutboxCode,
} from "../../template/packages/integrations/src/last-error.ts";

test("sanitizeLastError keeps only safe code, status, and allowlisted name", () => {
  const stored = sanitizeLastError({
    code: "HTTP_ERROR",
    httpStatus: 400,
    name: "NonRetriableError",
  });
  assert.equal(stored, "HTTP_ERROR | 400 | NonRetriableError");
});

test("sanitizeLastError maps unknown codes to UNKNOWN", () => {
  const stored = sanitizeLastError({
    code: "SOME_PROVIDER_BLOB",
    name: "Error",
  });
  assert.equal(stored, "UNKNOWN | Error");
  assert.equal(mapToSafeOutboxCode("EXTERNAL_TIMEOUT"), "EXTERNAL_TIMEOUT");
  assert.equal(mapToSafeOutboxCode("weird"), "UNKNOWN");
});

test("sanitizeLastError drops free-form names so email/NIR cannot appear", () => {
  const email = "alice@example.com";
  const nir = "1850175123456";
  const stored = sanitizeLastError({
    code: "PROVIDER_REJECT",
    httpStatus: 400,
    name: `leak-${email}-${nir}`,
  });
  assert.equal(stored, "PROVIDER_REJECT | 400");
  assert.doesNotMatch(stored, /@/);
  assert.doesNotMatch(stored, /alice/);
  assert.doesNotMatch(stored, /1850175123456/);
});
