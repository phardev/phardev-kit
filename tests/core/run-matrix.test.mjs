import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, test } from "node:test";
import { z } from "zod";
import { createCore } from "../../template/packages/core/src/index.ts";
import {mockDbNever, resetCoreTestRoles, requiredCoreDeps} from "../helpers/core-test.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixtureActionsDir = join(
  __dirname,
  "../fixtures/core/matrix-project/actions",
);

const roles = /** @type {const} */ (["member", "admin"]);
const permissions = /** @type {const} */ ({
  member: ["docs.list"],
  admin: ["docs.list", "docs.delete"],
});

/** @type {string[]} */
const tempDirs = [];

afterEach(() => {
  resetCoreTestRoles();
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

function tempActionsDir() {
  const dir = mkdtempSync(join(tmpdir(), "core-matrix-actions-"));
  tempDirs.push(dir);
  return dir;
}

function buildCore() {
  return createCore({
    ...requiredCoreDeps(),
    db: /** @type {any} */ (mockDbNever()),
    roles,
    permissions,
    publicActions: /** @type {const} */ ([]),
  });
}

test("runMatrix fails when a registered action has no matrix expectations", async () => {
  const actionsDir = tempActionsDir();
  const core = buildCore();
  core.defineAction({
    name: "docs.list",
    permission: "docs.list",
    input: z.object({}).strict(),
    output: z.object({ ok: z.literal(true) }),
    handler: async () => ({ ok: true }),
  });
  core.defineAction({
    name: "docs.delete",
    permission: "docs.delete",
    input: z.object({}).strict(),
    output: z.object({ ok: z.literal(true) }),
    handler: async () => ({ ok: true }),
  });

  await assert.rejects(
    () =>
      core.runMatrix({
        actionsDir,
        expected: {
          "docs.list": { member: "allow", admin: "allow" },
        },
      }),
    /Matrix missing entry for action "docs\.delete"/,
  );
});

test("runMatrix fails when an action file exports an unregistered action", async () => {
  const actionsDir = tempActionsDir();
  writeFileSync(
    join(actionsDir, "orphan.mjs"),
    `export const orphan = {
  name: "docs.orphan",
  kind: "private",
  permission: "docs.list",
  run: async () => ({ ok: true }),
};
`,
    "utf8",
  );

  const core = buildCore();
  core.defineAction({
    name: "docs.list",
    permission: "docs.list",
    input: z.object({}).strict(),
    output: z.object({ ok: z.literal(true) }),
    handler: async () => ({ ok: true }),
  });

  await assert.rejects(
    () =>
      core.runMatrix({
        actionsDir,
        expected: {
          "docs.list": { member: "allow", admin: "allow" },
        },
      }),
    /not registered|docs\.orphan/,
  );
});

test("runMatrix passes with fixture project/actions glob (2 roles)", async () => {
  resetCoreTestRoles();
  const { core, matrixExpected } = await import(
    "../fixtures/core/matrix-project/setup.mjs"
  );
  await core.runMatrix({
    actionsDir: fixtureActionsDir,
    expected: matrixExpected,
  });
});
