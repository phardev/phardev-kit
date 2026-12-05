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

test("projectJobs run after tick; default is none (#118 / 032)", async () => {
  const { runWorkerTick } = await import(
    "../../template/packages/integrations/src/worker/run-tick.ts"
  );
  const order = [];
  const sql = Object.assign(async () => {
    order.push("sql");
    return [];
  }, { end: async () => {} });
  await runWorkerTick({
    sql: /** @type {any} */ (sql),
    keyProvider: undefined,
    handlers: {},
    bailInterval: "60 seconds",
    batchSize: 10,
    timeoutMs: 500,
    inboundRawRetentionDays: 14,
    projectJobs: [
      {
        name: "claimQueue",
        run: async () => {
          order.push("job");
        },
      },
    ],
  });
  assert.ok(order.includes("sql"), "outbox/scheduled query sql");
  assert.ok(order.includes("job"), "project job ran");
});

test("projectJobs error logs name/code only and continues (#118 / 032)", async () => {
  const { runWorkerTick } = await import(
    "../../template/packages/integrations/src/worker/run-tick.ts"
  );
  const sql = Object.assign(async () => [], { end: async () => {} });
  const errors = [];
  const orig = console.error;
  console.error = (...args) => {
    errors.push(args.join(" "));
  };
  try {
    let second = false;
    await runWorkerTick({
      sql: /** @type {any} */ (sql),
      keyProvider: undefined,
      handlers: {},
      bailInterval: "60 seconds",
      batchSize: 10,
      timeoutMs: 200,
      inboundRawRetentionDays: 14,
      projectJobs: [
        {
          name: "boom",
          run: async () => {
            const err = new Error("secret PII should not leak");
            err.code = "23505";
            throw err;
          },
        },
        {
          name: "ok",
          run: async () => {
            second = true;
          },
        },
      ],
    });
    assert.equal(second, true, "second job still runs after first error");
    const joined = errors.join("\n");
    assert.match(joined, /worker_project_job_error/);
    assert.match(joined, /"name":"boom"/);
    assert.doesNotMatch(joined, /secret PII/);
  } finally {
    console.error = orig;
  }
});

test("createWorkerRuntime forwards projectJobs (#118 / 032)", async () => {
  let ran = false;
  const sql = Object.assign(async () => [], { end: async () => {} });
  const runtime = createWorkerRuntime({
    env: { WORKER_DATABASE_URL: "postgres://worker@127.0.0.1/db" },
    sql: /** @type {any} */ (sql),
    pollIntervalMs: 60_000,
    projectJobs: [
      {
        name: "demo",
        run: async () => {
          ran = true;
        },
      },
    ],
  });
  await runtime.tickOnce();
  assert.equal(ran, true);
  await runtime.stop();
});
