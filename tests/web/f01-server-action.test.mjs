import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { createProjectCore } from "../../template/packages/core/src/project/index.ts";
import { createTestSession } from "../../template/packages/core/src/engine/test-session.ts";
import { runPrivateAction } from "../../template/apps/web/src/server/run-private.ts";
import { UnauthorizedError } from "../../template/apps/web/src/server/unauthorized.ts";
import {
  mockDbOk,
  resetCoreTestRoles,
  requiredCoreDeps,
} from "../helpers/core-test.mjs";
import { randomBytes } from "node:crypto";

const ORG = "00000000-0000-7000-8000-0000000000a1";

afterEach(() => {
  resetCoreTestRoles();
});

function projectEnv() {
  return {
    DATABASE_URL: "postgres://unused",
    AUTH_FIELD_ENCRYPTION_KEY: randomBytes(32).toString("base64"),
  };
}

test("F-01: server action without session is refused", async () => {
  const project = createProjectCore({
    env: projectEnv(),
    db: /** @type {any} */ (mockDbOk()),
    ...requiredCoreDeps(),
  });

  await assert.rejects(
    () => runPrivateAction(project.demoPing, {}, async () => null),
    (err) => {
      assert.ok(err instanceof UnauthorizedError);
      assert.equal(err.status, 401);
      return true;
    },
  );
});

test("F-01: server action with session reaches core action", async () => {
  const project = createProjectCore({
    env: projectEnv(),
    db: /** @type {any} */ (mockDbOk()),
    ...requiredCoreDeps(),
  });
  const session = createTestSession({
    userId: "00000000-0000-7000-8000-000000000001",
    orgId: ORG,
    role: "member",
  });

  const out = await runPrivateAction(
    project.demoPing,
    {},
    async () => session,
  );
  assert.deepEqual(out, { ok: true, orgId: ORG });
});
