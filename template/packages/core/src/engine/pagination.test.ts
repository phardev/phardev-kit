import { describe, expect, test } from "vitest";
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  paginationSchema,
} from "./pagination.ts";

describe("paginationSchema", () => {
  test("applies default limit", () => {
    const parsed = paginationSchema().parse({});
    expect(parsed.limit).toBe(DEFAULT_PAGE_SIZE);
  });

  test("rejects limit above max", () => {
    expect(() => paginationSchema().parse({ limit: MAX_PAGE_SIZE + 1 })).toThrow();
  });
});
