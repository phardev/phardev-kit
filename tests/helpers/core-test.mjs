import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { resetAppRolesForTests } from "../../template/packages/db/src/roles.ts";
import {
  recordingAudit,
  testKeyProvider,
} from "./sinks-test.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
export const repoRoot = join(__dirname, "../..");
export const templateRoot = join(repoRoot, "template");
export const eslintFixtures = join(repoRoot, "eslint-fixtures/packages/core/src");

/** Mock db — begin must not run for permission/validation short-circuits. */
export function mockDbNever() {
  return {
    begin: async () => {
      throw new Error("db.begin must not run");
    },
  };
}

/**
 * Mock db for handlers that do not query — satisfies withTenant set_config calls.
 * @returns {import("../../template/packages/db/src/client.ts").Sql}
 */
export function mockDbOk() {
  return {
    begin: async (fn) => {
      const tx = async () => [{ set_config: "ok" }];
      return fn(tx);
    },
  };
}

export function resetCoreTestRoles() {
  resetAppRolesForTests();
}

/** Required createCore deps for tests (explicit sinks — not library defaults). */
export function requiredCoreDeps() {
  return {
    audit: recordingAudit(),
    keyProvider: testKeyProvider(),
  };
}
