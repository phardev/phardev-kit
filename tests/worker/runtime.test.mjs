import assert from "node:assert/strict";
import { test } from "node:test";
import { createWorkerRuntime } from "../../template/packages/integrations/src/worker/create-worker-runtime.ts";

test("worker runtime start/stop without hanging", async () => {
  const calls = { end: 0 };
  const sql = {
    end: async () => {
      calls.end += 1;
    },
  };
  // Inject fake sql that returns empty arrays for tagged template queries.
  const fakeSql = Object.assign(async () => [], sql);
  const runtime = createWorkerRuntime({
    env: { WORKER_DATABASE_URL: "postgres://worker@127.0.0.1/db" },
    sql: /** @type {any} */ (fakeSql),
    pollIntervalMs: 10_000,
  });
  await runtime.start();
  await runtime.stop();
  assert.equal(calls.end, 0); // injected sql — runtime does not own it
});

test("loadWorkerEnv rejects missing WORKER_DATABASE_URL", async () => {
  const { loadWorkerEnv } = await import(
    "../../template/packages/integrations/src/worker/env.ts"
  );
  assert.throws(() => loadWorkerEnv({}), /WORKER_DATABASE_URL|worker env/);
});
