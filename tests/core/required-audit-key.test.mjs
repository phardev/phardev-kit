import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { createCore } from "../../template/packages/core/src/index.ts";
import { createAuth } from "../../template/packages/auth/src/index.ts";
import { mockDbNever, resetCoreTestRoles } from "../helpers/core-test.mjs";
import { authTestEnv } from "../helpers/auth-test-env.mjs";
import { recordingEvents, testKeyProvider } from "../helpers/sinks-test.mjs";

import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();

afterEach(() => {
  resetCoreTestRoles();
});

test("createCore without audit throws at startup", () => {
  assert.throws(
    () =>
      createCore(
        /** @type {any} */ ({
          db: mockDbNever(),
          roles: ["member"],
          permissions: { member: ["x"] },
          publicActions: [],
          keyProvider: testKeyProvider(),
        }),
      ),
    /audit.*required/i,
  );
});

test("createCore without keyProvider throws at startup", () => {
  assert.throws(
    () =>
      createCore(
        /** @type {any} */ ({
          db: mockDbNever(),
          roles: ["member"],
          permissions: { member: ["x"] },
          publicActions: [],
          audit: { write: async () => {} },
        }),
      ),
    /keyProvider.*required/i,
  );
});

test("createAuth without events throws at startup", () => {
  assert.throws(
    () => createAuth(/** @type {any} */ ({ env: authTestEnv() })),
    /events.*required/i,
  );
});

test("createAuth with events starts", () => {
  const facade = createAuth({
    env: authTestEnv(),
    events: recordingEvents(),
  });
  assert.ok(facade.auth);
  return facade.close();
});
