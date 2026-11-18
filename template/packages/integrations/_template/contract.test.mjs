/**
 * Contract fake ↔ sandbox. Skipped without credentials (no CI network).
 * Copy next to the real client and set PROBE_CONTRACT=1 + PROBE_BASE_URL.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { createFakeProbeClient } from "./fake.ts";
import { createProbeClient } from "./client.ts";

const enabled = process.env.PROBE_CONTRACT === "1";
const baseUrl = process.env.PROBE_BASE_URL ?? "";

test(
  "probe contract: fake and sandbox agree on shape",
  { skip: !enabled || !baseUrl },
  async () => {
    const key = "contract-idempotency-key";
    const fake = createFakeProbeClient();
    const live = createProbeClient({ baseUrl, timeoutMs: 5_000 });
    const a = await fake.ping({ idempotencyKey: key });
    const b = await live.ping({ idempotencyKey: key });
    assert.equal(typeof a.ok, "boolean");
    assert.equal(typeof b.ok, "boolean");
    assert.equal(typeof a.id, "string");
    assert.equal(typeof b.id, "string");
  },
);
