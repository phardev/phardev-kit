import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createAuth } from "../../template/packages/auth/src/index.ts";
import { authTestEnv } from "../helpers/auth-test-env.mjs";
import {
  closeDbHelpers,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";

resolveTestPassword();

/** @type {Awaited<ReturnType<typeof createAuth>> | null} */
let facade = null;

before(async () => {
  await syncLoginPasswords();
  facade = createAuth({ env: authTestEnv() });
});

after(async () => {
  if (facade) await facade.close();
  await closeDbHelpers();
});

test("Better Auth telemetry is disabled explicitly", () => {
  assert.ok(facade);
  assert.equal(facade.telemetryEnabled, false);
  const opts = facade.auth.options;
  assert.equal(opts.telemetry?.enabled, false);
});
