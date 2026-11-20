import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { z } from "zod";
import { createCore } from "../../template/packages/core/src/index.ts";
import {
  ForbiddenError,
  ValidationError,
} from "../../template/packages/core/src/engine/errors.ts";
import { createTestSession } from "../../template/packages/core/src/engine/test-session.ts";
import { mockDbNever, mockDbOk, resetCoreTestRoles, requiredCoreDeps } from "../helpers/core-test.mjs";

const ORG_A = "00000000-0000-7000-8000-0000000000a1";
const ORG_B = "00000000-0000-7000-8000-0000000000b2";
const USER_A = "00000000-0000-7000-8000-000000000001";

const roles = /** @type {const} */ (["member", "admin"]);
const permissions = /** @type {const} */ ({
  member: ["docs.list"],
  admin: ["docs.list", "docs.delete"],
});

afterEach(() => {
  resetCoreTestRoles();
});

function buildCore(db = mockDbNever()) {
  return createCore({
    ...requiredCoreDeps(),
    db: /** @type {any} */ (db),
    roles,
    permissions,
    publicActions: /** @type {const} */ ([]),
  });
}

test("F-02: strict input rejects orgId/role/userId and they never become actor", async () => {
  /** @type {unknown} */
  let seenActor = null;
  const core = buildCore(mockDbOk());
  const listDocs = core.defineAction({
    name: "docs.list",
    permission: "docs.list",
    input: z.object({ q: z.string().optional() }).strict(),
    output: z.object({ ok: z.literal(true) }),
    handler: async (_input, ctx) => {
      seenActor = ctx.actor;
      return { ok: true };
    },
  });

  const session = createTestSession({
    userId: USER_A,
    orgId: ORG_A,
    role: "member",
  });

  await assert.rejects(
    () =>
      listDocs.run(
        {
          q: "x",
          orgId: ORG_B,
          role: "admin",
          userId: "attacker",
        },
        session,
      ),
    ValidationError,
  );
  assert.equal(seenActor, null);

  const out = await listDocs.run({ q: "ok" }, session);
  assert.deepEqual(out, { ok: true });
  assert.deepEqual(seenActor, {
    userId: USER_A,
    orgId: ORG_A,
    role: "member",
  });
});

test("permission checked before input validation — ForbiddenError not ValidationError", async () => {
  const core = buildCore(mockDbNever());
  const del = core.defineAction({
    name: "docs.delete",
    permission: "docs.delete",
    input: z.object({ id: z.string().uuid() }).strict(),
    output: z.object({ ok: z.literal(true) }),
    handler: async () => ({ ok: true }),
  });

  const member = createTestSession({
    userId: USER_A,
    orgId: ORG_A,
    role: "member",
  });

  await assert.rejects(
    () => del.run({ id: "not-a-uuid", extra: true }, member),
    (err) => {
      assert.ok(err instanceof ForbiddenError);
      assert.equal(err.message, "Forbidden");
      assert.equal(err.code, "FORBIDDEN");
      return true;
    },
  );
});

test("output schema strips undeclared fields (F-41)", async () => {
  const core = buildCore(mockDbOk());
  const listDocs = core.defineAction({
    name: "docs.list",
    permission: "docs.list",
    input: z.object({}).strict(),
    output: z.object({ ok: z.boolean() }),
    handler: async () => ({ ok: true, secret: "leak" }),
  });

  const session = createTestSession({
    userId: USER_A,
    orgId: ORG_A,
    role: "member",
  });

  const out = await listDocs.run({}, session);
  assert.deepEqual(out, { ok: true });
  assert.equal("secret" in out, false);
});

test("private action listed in publicActions fails at define time", () => {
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
