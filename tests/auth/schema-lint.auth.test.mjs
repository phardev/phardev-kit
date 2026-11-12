import assert from "node:assert/strict";
import { test } from "node:test";
import { lintSchema } from "../../template/packages/db/src/lint-schema.ts";
import {
  account,
  invitation,
  loginLockout,
  member,
  organization,
  rateLimit,
  session,
  twoFactor,
  user,
  verification,
} from "../../template/packages/db/src/schemas/auth-tables.ts";

test("auth tables pass schema linter", () => {
  const result = lintSchema([
    user,
    organization,
    session,
    account,
    verification,
    member,
    invitation,
    twoFactor,
    rateLimit,
    loginLockout,
  ]);
  assert.equal(result.ok, true, JSON.stringify(result.issues, null, 2));
});
