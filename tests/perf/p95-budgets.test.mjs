import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { evaluateP95 } from "../../template/.kit/scripts/perf/p95-budgets.mjs";

test("p95 under budget is ok", () => {
  const r = evaluateP95([10, 20, 30, 40], 50, { night: true, margin: 1 });
  assert.equal(r.ok, true);
});

test("p95 over budget warns off-night", () => {
  const r = evaluateP95([100, 200, 300], 50, { night: false, margin: 1 });
  assert.equal(r.ok, true);
  assert.match(r.warning ?? "", /warn only/i);
});

test("p95 fails after streak on night", () => {
  const dir = mkdtempSync(join(tmpdir(), "p95-"));
  const streakFile = join(dir, "streak");
  try {
    const first = evaluateP95([500], 100, {
      night: true,
      margin: 1,
      streakFile,
      failAfter: 2,
    });
    assert.equal(first.ok, true);
    assert.match(first.warning ?? "", /1\/2/);
    const second = evaluateP95([500], 100, {
      night: true,
      margin: 1,
      streakFile,
      failAfter: 2,
    });
    assert.equal(second.ok, false);
    assert.equal(readFileSync(streakFile, "utf8").trim(), "2");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
