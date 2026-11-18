import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  findLimitMaxCalls,
  findListActionsWithoutPagination,
  KIT_MAX_PAGE_SIZE,
  loadMaxPageSize,
  parseMaxLiteral,
} from "../../template/.kit/scripts/ci/pagination-lint.mjs";

const LIST = "packages/core/src/project/actions/list-things.ts";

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
  const v = findListActionsWithoutPagination(src, LIST);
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
  const v = findListActionsWithoutPagination(src, LIST);
  assert.equal(v.length, 0);
});

test("action non-liste → OK", () => {
  const src = `
    core.defineAction({ name: "createThing", permission: "write", input: z.object({}), handler: async () => {} });
  `;
  const v = findListActionsWithoutPagination(
    src,
    "packages/core/src/project/actions/create-thing.ts",
  );
  assert.equal(v.length, 0);
});

test("list action max(100) → OK", () => {
  const src = `
    export function register(core) {
      return core.defineAction({
        name: "listThings",
        permission: "read",
        input: z.object({
          limit: z.number().int().min(1).max(100).default(20),
        }),
        handler: async () => [],
      });
    }
  `;
  const v = findListActionsWithoutPagination(src, LIST, {
    maxPageSize: KIT_MAX_PAGE_SIZE,
  });
  assert.equal(v.length, 0);
});

test("list action max(100000) → échec", () => {
  const src = `
    export function register(core) {
      return core.defineAction({
        name: "listThings",
        permission: "read",
        input: z.object({
          limit: z.number().max(100000),
        }),
        handler: async () => [],
      });
    }
  `;
  const v = findListActionsWithoutPagination(src, LIST, {
    maxPageSize: KIT_MAX_PAGE_SIZE,
  });
  assert.equal(v.length, 1);
  assert.match(v[0], /100000.*maxPageSize|plafond/i);
});

test("list action max(variable) → échec", () => {
  const src = `
    const MAX_THINGS = 50;
    export function register(core) {
      return core.defineAction({
        name: "listThings",
        permission: "read",
        input: z.object({
          limit: z.number().max(MAX_THINGS),
        }),
        handler: async () => [],
      });
    }
  `;
  const v = findListActionsWithoutPagination(src, LIST);
  assert.equal(v.length, 1);
  assert.match(v[0], /non littéral|MAX_THINGS/i);
});

test("list action max(variable) justifié → OK", () => {
  const src = `
    export function register(core) {
      return core.defineAction({
        name: "listThings",
        permission: "read",
        input: z.object({ limit: z.number().max(DYNAMIC) }),
        handler: async () => [],
      });
    }
  `;
  const v = findListActionsWithoutPagination(src, LIST, {
    justifiedRefs: new Set([`${LIST}:pagination-nonliteral-max`]),
  });
  assert.equal(v.length, 0);
});

test("parseMaxLiteral + findLimitMaxCalls", () => {
  assert.equal(parseMaxLiteral("100"), 100);
  assert.equal(parseMaxLiteral("MAX_PAGE_SIZE"), null);
  assert.equal(parseMaxLiteral("50 + 10"), null);
  const caps = findLimitMaxCalls(
    "limit: z.number().max(100),\npageSize: z.number().max(FOO)",
  );
  assert.equal(caps.length, 2);
  assert.equal(caps[0].literal, 100);
  assert.equal(caps[1].literal, null);
});

test("loadMaxPageSize lit kit.config sinon constante kit", () => {
  assert.equal(loadMaxPageSize("/tmp/no-such-kit-config-root"), KIT_MAX_PAGE_SIZE);
  const dir = mkdtempSync(join(tmpdir(), "pag-max-"));
  try {
    writeFileSync(
      join(dir, "kit.config.ts"),
      "export const kitConfig = { maxPageSize: 40 };\n",
    );
    assert.equal(loadMaxPageSize(dir), 40);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
