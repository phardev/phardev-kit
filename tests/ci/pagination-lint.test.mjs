import assert from "node:assert/strict";
import { test } from "node:test";
import { findListActionsWithoutPagination } from "../../template/.kit/scripts/ci/pagination-lint.mjs";

test("list action sans paginationSchema → violation", () => {
  const src = `
    export function register(core) {
      return core.defineAction({
        name: "listThings",
        permission: "read",
        input: z.object({}),
        handler: async () => [],
      });
    }
  `;
  const v = findListActionsWithoutPagination(src, "packages/core/src/project/actions/list-things.ts");
  assert.equal(v.length, 1);
});

test("list action avec paginationSchema → OK", () => {
  const src = `
    export function register(core) {
      return core.defineAction({
        name: "listThings",
        permission: "read",
        input: core.paginationSchema(),
        handler: async () => [],
      });
    }
  `;
  const v = findListActionsWithoutPagination(src, "packages/core/src/project/actions/list-things.ts");
  assert.equal(v.length, 0);
});

test("action non-liste → OK", () => {
  const src = `
    core.defineAction({ name: "createThing", permission: "write", input: z.object({}), handler: async () => {} });
  `;
  const v = findListActionsWithoutPagination(src, "packages/core/src/project/actions/create-thing.ts");
  assert.equal(v.length, 0);
});
