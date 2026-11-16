import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import {
  DEFAULT_SESSION_IDLE_SECONDS,
  DEFAULT_SESSION_MAX_AGE_SECONDS,
} from "../../template/packages/auth/src/index.ts";
import { authTestEnv, createTestAuth } from "../helpers/auth-test-env.mjs";
import {
  closeDbHelpers,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";

import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();

resolveTestPassword();

/** @type {ReturnType<typeof createAuth> | null} */
let facade = null;

before(async () => {
  await syncLoginPasswords();
  facade = createTestAuth({ env: authTestEnv() });
});

after(async () => {
  if (facade) await facade.close();
  await closeDbHelpers();
});

test("session max age and idle timeout use prudent kit defaults", () => {
  assert.ok(facade);
  assert.equal(facade.kit.sessionMaxAgeSeconds, DEFAULT_SESSION_MAX_AGE_SECONDS);
  assert.equal(
    facade.kit.sessionIdleTimeoutSeconds,
    DEFAULT_SESSION_IDLE_SECONDS,
  );
  assert.equal(
    facade.auth.options.session?.expiresIn,
    DEFAULT_SESSION_MAX_AGE_SECONDS,
  );
  assert.equal(
    facade.auth.options.session?.updateAge,
    DEFAULT_SESSION_IDLE_SECONDS,
  );
});
