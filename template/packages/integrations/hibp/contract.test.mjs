/** Live HIBP contract — skipped unless HIBP_CONTRACT=1 (no CI network). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHibpLeakedPasswordChecker } from "./client.ts";
import { createFakeHibpLeakedPasswordChecker } from "./fake.ts";

const enabled = process.env.HIBP_CONTRACT === "1";

test(
  "HIBP contract: known-leaked password matches range API",
  { skip: !enabled },
  async () => {
    const live = createHibpLeakedPasswordChecker({ timeoutMs: 8_000 });
    const fake = createFakeHibpLeakedPasswordChecker({
      leaked: ["Password123!"],
    });
    assert.equal(await fake.isLeaked("Password123!"), true);
    assert.equal(await live.isLeaked("Password123!"), true);
  },
);
