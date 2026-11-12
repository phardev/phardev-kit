import { requiredCoreDeps } from "../../../helpers/core-test.mjs";
/**
 * Fixture core instance for matrix / actions-dir glob tests.
 */
import { z } from "zod";
import { createCore } from "../../../../template/packages/core/src/index.ts";

const roles = /** @type {const} */ (["member", "admin"]);
const permissions = /** @type {const} */ ({
  member: ["docs.list"],
  admin: ["docs.list", "docs.delete"],
});

const mockDb = {
  begin: async () => {
    throw new Error("matrix fixture must not hit db");
  },
};

export const core = createCore({
    ...requiredCoreDeps(),
  db: /** @type {any} */ (mockDb),
  roles,
  permissions,
  publicActions: /** @type {const} */ (["health.check"]),
});

export const listDocs = core.defineAction({
  name: "docs.list",
  permission: "docs.list",
  input: z.object({}).strict(),
  output: z.object({ ok: z.literal(true) }),
  handler: async () => ({ ok: true }),
});

export const deleteDocs = core.defineAction({
  name: "docs.delete",
  permission: "docs.delete",
  input: z.object({}).strict(),
  output: z.object({ ok: z.literal(true) }),
  handler: async () => ({ ok: true }),
});

export const health = core.definePublicAction({
  name: "health.check",
  input: z.object({}).strict(),
  output: z.object({ ok: z.literal(true) }),
  handler: async () => ({ ok: true }),
});

export const matrixExpected = {
  "docs.list": { member: "allow", admin: "allow" },
  "docs.delete": { member: "deny", admin: "allow" },
  "health.check": { member: "allow", admin: "allow" },
};
