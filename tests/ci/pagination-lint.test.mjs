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

test("list action avec plafond max maison (sans paginationSchema) → OK", () => {
  const src = `
    const MAX_THINGS = 50;
    export function register(core) {
      return core.defineAction({
        name: "listThings",
        permission: "read",
        input: z.object({
          limit: z.number().int().min(1).max(MAX_THINGS).default(20),
          cursor: z.string().optional(),
        }),
        handler: async () => [],
      });
    }
  `;
  const v = findListActionsWithoutPagination(src, "packages/core/src/project/actions/list-things.ts");
  assert.equal(v.length, 0);
});

test("list action avec MAX_PAGE_SIZE partagé (sans paginationSchema) → OK", () => {
  const src = `
    import { MAX_PAGE_SIZE } from "@repo/core";
    export function register(core) {
      return core.defineAction({
        name: "searchItems",
        permission: "read",
        input: z.object({ q: z.string(), limit: z.number().max(MAX_PAGE_SIZE) }),
        handler: async () => [],
      });
    }
  `;
  const v = findListActionsWithoutPagination(
    src,
    "packages/core/src/project/actions/search-items.ts",
  );
  assert.equal(v.length, 0);
});

test("list action sans paginationSchema ni plafond → violation", () => {
  const src = `
    export function register(core) {
      return core.defineAction({
        name: "listThings",
        permission: "read",
        input: z.object({ cursor: z.string().optional() }),
        handler: async () => [],
      });
    }
  `;
  const v = findListActionsWithoutPagination(src, "packages/core/src/project/actions/list-things.ts");
  assert.equal(v.length, 1);
  assert.match(v[0], /paginationSchema|plafond/i);
});
