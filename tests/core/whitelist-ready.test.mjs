import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { z } from "zod";
import { createCore } from "../../template/packages/core/src/index.ts";
import { createTestSession } from "../../template/packages/core/src/engine/test-session.ts";
import {mockDbNever, mockDbOk, resetCoreTestRoles, requiredCoreDeps} from "../helpers/core-test.mjs";

const ORG_A = "00000000-0000-7000-8000-0000000000a1";
const roles = /** @type {const} */ (["member", "admin"]);
const permissions = /** @type {const} */ ({
  member: ["docs.list"],
  admin: ["docs.list"],
});

afterEach(() => {
  resetCoreTestRoles();
});

test("first run() fails when whitelist is inconsistent (app never calls assertReady)", async () => {
  const core = createCore({
    ...requiredCoreDeps(),
    db: /** @type {any} */ (mockDbNever()),
    roles,
    permissions,
    publicActions: /** @type {const} */ (["health.check"]),
  });
  const listDocs = core.defineAction({
    name: "docs.list",
    permission: "docs.list",
    input: z.object({}).strict(),
    output: z.object({ ok: z.literal(true) }),
    handler: async () => ({ ok: true }),
  });
  const session = createTestSession({
    userId: "00000000-0000-7000-8000-000000000001",
    orgId: ORG_A,
    role: "member",
  });

  await assert.rejects(
    () => listDocs.run({}, session),
    /health\.check|without definePublicAction/,
  );
  // Memoized failure — second run also refuses
  await assert.rejects(
    () => listDocs.run({}, session),
    /health\.check|without definePublicAction/,
  );
});

test("first run() succeeds when whitelist matches registered public actions", async () => {
  const core = createCore({
    ...requiredCoreDeps(),
    db: /** @type {any} */ (mockDbOk()),
    roles,
    permissions,
    publicActions: /** @type {const} */ (["health.check"]),
  });
  core.definePublicAction({
    name: "health.check",
    input: z.object({}).strict(),
    output: z.object({ ok: z.literal(true) }),
    handler: async () => ({ ok: true }),
  });
  const listDocs = core.defineAction({
    name: "docs.list",
    permission: "docs.list",
    input: z.object({}).strict(),
    output: z.object({ ok: z.literal(true) }),
    handler: async () => ({ ok: true }),
  });
  const session = createTestSession({
    userId: "00000000-0000-7000-8000-000000000001",
    orgId: ORG_A,
    role: "member",
  });
  const out = await listDocs.run({}, session);
  assert.deepEqual(out, { ok: true });
});

test("private action cannot be listed in publicActions", () => {
  const core = createCore({
    ...requiredCoreDeps(),
    db: /** @type {any} */ (mockDbNever()),
    roles,
    permissions,
    publicActions: /** @type {const} */ (["docs.list"]),
  });
  assert.throws(
    () =>
      core.defineAction({
        name: "docs.list",
        permission: "docs.list",
        input: z.object({}).strict(),
        output: z.object({ ok: z.boolean() }),
        handler: async () => ({ ok: true }),
      }),
    /must not appear in publicActions/,
  );
});
