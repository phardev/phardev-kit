import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { z } from "zod";
import {
  DEFAULT_MAX_INPUT_BYTES,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  createCore,
  paginationSchema,
  ValidationError,
} from "../../template/packages/core/src/index.ts";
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

test("paginationSchema applies default and rejects above max", () => {
  const schema = paginationSchema();
  assert.equal(schema.parse({}).limit, DEFAULT_PAGE_SIZE);
  assert.equal(schema.parse({ limit: 5 }).limit, 5);
  assert.throws(() => schema.parse({ limit: MAX_PAGE_SIZE + 1 }));
  assert.throws(() =>
    paginationSchema({ maxLimit: 10 }).parse({ limit: 11 }),
  );
});

test("createCore paginationSchema uses CoreLimits defaultPageSize / maxPageSize", () => {
  const core = createCore({
    ...requiredCoreDeps(),
    db: /** @type {any} */ (mockDbNever()),
    roles,
    permissions,
    publicActions: /** @type {const} */ ([]),
    limits: { defaultPageSize: 20, maxPageSize: 50 },
  });
  const schema = core.paginationSchema();
  assert.equal(schema.parse({}).limit, 20);
  assert.throws(() => schema.parse({ limit: 100 }));
  assert.equal(schema.parse({ limit: 50 }).limit, 50);
});

test("oversized input is rejected before permission / db", async () => {
  const core = createCore({
    ...requiredCoreDeps(),
    db: /** @type {any} */ (mockDbNever()),
    roles,
    permissions,
    publicActions: /** @type {const} */ ([]),
    limits: { maxInputBytes: 32 },
  });
  const listDocs = core.defineAction({
    name: "docs.list",
    permission: "docs.list",
    input: z.object({ q: z.string() }).strict(),
    output: z.object({ ok: z.literal(true) }),
    handler: async () => ({ ok: true }),
  });
  const session = createTestSession({
    userId: "00000000-0000-7000-8000-000000000001",
    orgId: ORG_A,
    role: "member",
  });
  await assert.rejects(
    () => listDocs.run({ q: "x".repeat(DEFAULT_MAX_INPUT_BYTES) }, session),
    ValidationError,
  );
});

test("input within default maxInputBytes is accepted", async () => {
  const core = createCore({
    ...requiredCoreDeps(),
    db: /** @type {any} */ (mockDbOk()),
    roles,
    permissions,
    publicActions: /** @type {const} */ ([]),
  });
  const listDocs = core.defineAction({
    name: "docs.list",
    permission: "docs.list",
    input: z.object({ q: z.string() }).strict(),
    output: z.object({ ok: z.literal(true) }),
    handler: async () => ({ ok: true }),
  });
  const session = createTestSession({
    userId: "00000000-0000-7000-8000-000000000001",
    orgId: ORG_A,
    role: "member",
  });
  const out = await listDocs.run({ q: "ok" }, session);
  assert.deepEqual(out, { ok: true });
});
