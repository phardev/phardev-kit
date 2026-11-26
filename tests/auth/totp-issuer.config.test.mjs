import assert from "node:assert/strict";
import { test } from "node:test";
import {
  assertAuthKitConfig,
  defaultAuthKitConfig,
} from "../../template/packages/auth/src/index.ts";
import { authTestEnv, createTestAuth } from "../helpers/auth-test-env.mjs";

import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();

test("totpIssuer defaults to phardev", () => {
  assert.equal(defaultAuthKitConfig.totpIssuer, "phardev");
});

test("createAuth merges kit.totpIssuer", async () => {
  const facade = createTestAuth({
    env: authTestEnv(),
    kit: { totpIssuer: "Acme Pharmacy" },
  });
  assert.equal(facade.kit.totpIssuer, "Acme Pharmacy");
  await facade.close();
});

test("assertAuthKitConfig rejects empty totpIssuer", () => {
  assert.throws(
    () =>
      assertAuthKitConfig({
        ...defaultAuthKitConfig,
        totpIssuer: "   ",
      }),
    /totpIssuer/,
  );
});
