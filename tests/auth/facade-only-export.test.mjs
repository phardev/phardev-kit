import assert from "node:assert/strict";
import { test } from "node:test";
import * as authPkg from "../../template/packages/auth/src/index.ts";

test("getVerifiedSession is not a public package export", () => {
  assert.equal(
    "getVerifiedSession" in authPkg,
    false,
    "use createAuth().getVerifiedSession only",
  );
  assert.equal(
    "needsTwoFactorScreen" in authPkg,
    false,
    "use createAuth().needsTwoFactorScreen only",
  );
  assert.equal(typeof authPkg.createAuth, "function");
  assert.equal(typeof authPkg.purgeStaleLoginLockouts, "function");
});
