import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { z } from "zod";
import { createCore } from "../../template/packages/core/src/index.ts";
import {
  TimeoutError,
  isTimeoutError,
} from "../../template/packages/core/src/engine/errors.ts";
import { createTestSession } from "../../template/packages/core/src/engine/test-session.ts";
import {
  mockDbNever,
  mockDbOk,
  resetCoreTestRoles,
  requiredCoreDeps,
} from "../helpers/core-test.mjs";

const ORG_A = "00000000-0000-7000-8000-0000000000a1";
const USER_A = "00000000-0000-7000-8000-000000000001";

const roles = /** @type {const} */ (["member", "admin"]);
const permissions = /** @type {const} */ ({
  member: ["docs.list"],
  admin: ["docs.list"],
});

afterEach(() => {
  resetCoreTestRoles();
});

test("defineAction rejects TimeoutError when handler exceeds actionTimeoutMs", async () => {
  const core = createCore({
    ...requiredCoreDeps(),
    db: /** @type {any} */ (mockDbOk()),
    roles,
    permissions,
    publicActions: /** @type {const} */ ([]),
    limits: { actionTimeoutMs: 40 },
  });
  const slow = core.defineAction({
    name: "docs.list",
    permission: "docs.list",
    input: z.object({}).strict(),
    output: z.object({ ok: z.literal(true) }),
    handler: async () => {
      await new Promise((r) => setTimeout(r, 200));
      return { ok: true };
    },
  });

  const session = createTestSession({
    userId: USER_A,
    orgId: ORG_A,
    role: "member",
  });

  await assert.rejects(() => slow.run({}, session), (err) => {
    assert.ok(err instanceof TimeoutError);
    assert.ok(isTimeoutError(err));
    assert.equal(err.code, "TIMEOUT");
    assert.equal(err.status, 504);
    assert.equal(err.message, "Request timed out");
    return true;
  });
});

test("definePublicAction rejects TimeoutError when handler exceeds actionTimeoutMs", async () => {
  const core = createCore({
    ...requiredCoreDeps(),
    db: /** @type {any} */ (mockDbNever()),
    roles,
    permissions,
    publicActions: /** @type {const} */ (["health.ping"]),
    limits: { actionTimeoutMs: 40 },
  });
  const ping = core.definePublicAction({
    name: "health.ping",
    input: z.object({}).strict(),
    output: z.object({ ok: z.literal(true) }),
    handler: async () => {
      await new Promise((r) => setTimeout(r, 200));
      return { ok: true };
    },
  });

  await assert.rejects(() => ping.run({}), TimeoutError);
});

test("fast action resolves under actionTimeoutMs", async () => {
  const core = createCore({
    ...requiredCoreDeps(),
    db: /** @type {any} */ (mockDbOk()),
    roles,
    permissions,
    publicActions: /** @type {const} */ ([]),
    limits: { actionTimeoutMs: 5_000 },
  });
  const list = core.defineAction({
    name: "docs.list",
    permission: "docs.list",
    input: z.object({}).strict(),
    output: z.object({ ok: z.literal(true) }),
    handler: async () => ({ ok: true }),
  });

  const session = createTestSession({
    userId: USER_A,
    orgId: ORG_A,
    role: "member",
  });

  assert.deepEqual(await list.run({}, session), { ok: true });
});
