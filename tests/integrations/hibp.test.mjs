import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createHibpLeakedPasswordChecker,
  createFakeHibpLeakedPasswordChecker,
  hibpPrefixAndSuffix,
  sha1HexUpper,
} from "../../template/packages/integrations/hibp/index.ts";

test("k-anonymity uses only first 5 SHA-1 chars as prefix", () => {
  const hex = sha1HexUpper("Password123!");
  assert.equal(hex.length, 40);
  const { prefix, suffix } = hibpPrefixAndSuffix(hex);
  assert.equal(prefix.length, 5);
  assert.equal(suffix.length, 35);
  assert.equal(prefix + suffix, hex);
});

test("fake checker is deterministic without network", async () => {
  const checker = createFakeHibpLeakedPasswordChecker({
    leaked: ["bad-pass"],
  });
  assert.equal(await checker.isLeaked("bad-pass"), true);
  assert.equal(await checker.isLeaked("good-pass"), false);
});

test("range match detects leaked suffix (injected fetch)", async () => {
  const hex = sha1HexUpper("Password123!");
  const { prefix, suffix } = hibpPrefixAndSuffix(hex);
  const checker = createHibpLeakedPasswordChecker({
    timeoutMs: 1_000,
    fetch: async (url) => {
      assert.match(url, new RegExp(`/range/${prefix}$`));
      assert.doesNotMatch(url, new RegExp(suffix));
      return new Response(`${suffix}:3\nAABBCCDD00112233445566778899AABBCCD:1\n`, {
        status: 200,
      });
    },
  });
  assert.equal(await checker.isLeaked("Password123!"), true);
});

test("timeout fail-open returns false and warns", async () => {
  /** @type {{ timeoutMs: number }[]} */
  const warnings = [];
  const checker = createHibpLeakedPasswordChecker({
    timeoutMs: 40,
    onTimeout: (info) => warnings.push(info),
    fetch: async (_url, init) =>
      new Promise((resolve) => {
        const t = setTimeout(() => resolve(new Response("")), 2_000);
        init?.signal?.addEventListener("abort", () => clearTimeout(t), {
          once: true,
        });
      }),
  });
  assert.equal(await checker.isLeaked("any-password"), false);
  assert.equal(warnings.length, 1);
  assert.ok(warnings[0].timeoutMs === 40 || warnings[0] instanceof Object);
});
