import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { createProjectCore } from "../../template/packages/core/src/project/create-project-core.ts";
import { generateMasterKeyBase64 } from "../../template/packages/db/src/crypto/index.ts";
import {
  mockDbOk,
  resetCoreTestRoles,
} from "../helpers/core-test.mjs";

afterEach(() => {
  resetCoreTestRoles();
});

test("system.health is a public action returning ok", async () => {
  const facade = createProjectCore({
    env: {
      DATABASE_URL: "postgres://unused",
      AUTH_FIELD_ENCRYPTION_KEY: generateMasterKeyBase64(),
    },
    db: /** @type {any} */ (mockDbOk()),
  });
  const out = await facade.health.run({});
  assert.deepEqual(out, { ok: true });
  await facade.close();
});
