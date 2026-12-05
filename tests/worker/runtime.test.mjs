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

test("projectJobs run when provided (#118 / 032)", async () => {
  const { runWorkerTick } = await import(
    "../../template/packages/integrations/src/worker/run-tick.ts"
  );
  const order = [];
  const sql = Object.assign(
    async () => {
      order.push("sql");
      return [];
    },
    { end: async () => {} },
  );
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

test("createWorkerRuntime without projectJobs runs none (#118 / 032)", async () => {
  let projectJobCount = 0;
  const sql = Object.assign(async () => [], { end: async () => {} });
  const without = createWorkerRuntime({
    env: { WORKER_DATABASE_URL: "postgres://worker@127.0.0.1/db" },
    sql: /** @type {any} */ (sql),
    pollIntervalMs: 60_000,
    // intentionally omit projectJobs — default must be none
  });
  await without.tickOnce();
  assert.equal(projectJobCount, 0);

  const withJobs = createWorkerRuntime({
    env: { WORKER_DATABASE_URL: "postgres://worker@127.0.0.1/db" },
    sql: /** @type {any} */ (sql),
    pollIntervalMs: 60_000,
    projectJobs: [
      {
        name: "demo",
        run: async () => {
          projectJobCount += 1;
        },
      },
    ],
  });
  await withJobs.tickOnce();
  assert.equal(projectJobCount, 1);

  // Default runtime still has no jobs after another tick
  await without.tickOnce();
  assert.equal(projectJobCount, 1);

  await without.stop();
  await withJobs.stop();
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

test("projectJobs timeout interrupts, logs code/name, continues (#118 / 032)", async () => {
  const { runWorkerTick } = await import(
    "../../template/packages/integrations/src/worker/run-tick.ts"
  );
  const sql = Object.assign(async () => [], { end: async () => {} });
  const errors = [];
  const orig = console.error;
  console.error = (...args) => {
    errors.push(args.join(" "));
  };
  let slowFinished = false;
  let nextRan = false;
  try {
    await runWorkerTick({
      sql: /** @type {any} */ (sql),
      keyProvider: undefined,
      handlers: {},
      bailInterval: "60 seconds",
      batchSize: 10,
      timeoutMs: 5_000,
      inboundRawRetentionDays: 14,
      projectJobs: [
        {
          name: "slow",
          timeoutMs: 40,
          run: async (_sql, signal) => {
            await new Promise((resolve) => {
              const timer = setTimeout(() => {
                slowFinished = true;
                resolve(undefined);
              }, 5_000);
              // Honour abort: stop work; withTimeout rejects TimeoutError.
              signal.addEventListener(
                "abort",
                () => {
                  clearTimeout(timer);
                },
                { once: true },
              );
            });
          },
        },
        {
          name: "afterSlow",
          run: async () => {
            nextRan = true;
          },
        },
      ],
    });
    assert.equal(slowFinished, false, "slow job must not finish after timeout");
    assert.equal(nextRan, true, "following job must run after timeout");
    const joined = errors.join("\n");
    assert.match(joined, /worker_project_job_error/);
    assert.match(joined, /"name":"slow"/);
    assert.match(joined, /EXTERNAL_TIMEOUT|TimeoutError/);
    assert.doesNotMatch(joined, /aborted/);
  } finally {
    console.error = orig;
  }

  // Next tick still works
  let tick2 = false;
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
        name: "tick2",
        run: async () => {
          tick2 = true;
        },
      },
    ],
  });
  assert.equal(tick2, true, "subsequent tick still runs projectJobs");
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
