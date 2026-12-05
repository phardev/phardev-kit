import {
  createDb,
  type KeyProvider,
  type Sql,
} from "@repo/db";
import { mapToSafeOutboxCode, sanitizeLastError } from "../last-error.ts";
import type { OutboundHandler } from "../outbox/dispatch.ts";
import { loadWorkerEnv } from "./env.ts";
import { resolveWorkerKeyProvider } from "./key-provider.ts";
import {
  runWorkerTick,
  type WorkerProjectJob,
} from "./run-tick.ts";

export type { WorkerProjectJob };

export type CreateWorkerRuntimeOptions = {
  env?: NodeJS.ProcessEnv;
  sql?: Sql;
  keyProvider?: KeyProvider;
  handlers?: Record<string, OutboundHandler>;
  pollIntervalMs?: number;
  bailInterval?: string;
  batchSize?: number;
  inboundRawRetentionDays?: number;
  timeoutMs?: number;
  onDead?: (row: { id: string; service: string }, error: string) => void;
  /** File métier projet — après outbox/scheduled (#118 / 032). Défaut = []. */
  projectJobs?: readonly WorkerProjectJob[];
};

export type WorkerRuntime = {
  start: () => Promise<void>;
  stop: () => Promise<void>;
  /** Run one poll cycle (tests). */
  tickOnce: () => Promise<void>;
};

/**
 * Outbox + scheduled loop. apps/worker wires SIGTERM → stop().
 */
export function createWorkerRuntime(
  opts: CreateWorkerRuntimeOptions = {},
): WorkerRuntime {
  const source = opts.env ?? process.env;
  const env = loadWorkerEnv(source);
  const ownsSql = opts.sql === undefined;
  const sql = opts.sql ?? createDb(env.WORKER_DATABASE_URL);
  const pollIntervalMs = opts.pollIntervalMs ?? 1_000;
  const bailInterval = opts.bailInterval ?? "60 seconds";
  const batchSize = opts.batchSize ?? 10;
  const inboundRawRetentionDays = opts.inboundRawRetentionDays ?? 14;
  const timeoutMs = opts.timeoutMs ?? 5_000;
  const handlers = opts.handlers ?? {};
  const projectJobs = opts.projectJobs ?? [];
  const keyProvider = resolveWorkerKeyProvider(source, opts.keyProvider);

  let running = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let tickChain: Promise<void> = Promise.resolve();

  const onDead = (r: { id: string; service: string }, error: string) => {
    // `error` is already sanitizeLastError output (no message / PII).
    console.error(
      JSON.stringify({
        alert: "outbox_dead",
        id: r.id,
        service: r.service,
        error,
      }),
    );
    opts.onDead?.(r, error);
  };

  const tick = () =>
    runWorkerTick({
      sql,
      keyProvider,
      handlers,
      bailInterval,
      batchSize,
      timeoutMs,
      inboundRawRetentionDays,
      onDead,
      projectJobs,
    });

  function scheduleNext(): void {
    if (!running) return;
    timer = setTimeout(() => {
      tickChain = tickChain
        .then(tick)
        .catch((err) => {
          const code =
            err instanceof Error && "code" in err
              ? mapToSafeOutboxCode(String((err as { code: unknown }).code))
              : "UNKNOWN";
          console.error(
            JSON.stringify({
              alert: "worker_tick_error",
              name: err instanceof Error ? err.name : "Error",
              code: sanitizeLastError({
                code,
                name: err instanceof Error ? err.name : "Error",
              }),
            }),
          );
        })
        .finally(scheduleNext);
    }, pollIntervalMs);
  }

  return {
    async start() {
      if (running) return;
      running = true;
      scheduleNext();
    },
    async stop() {
      running = false;
      if (timer) clearTimeout(timer);
      timer = null;
      await tickChain;
      if (ownsSql) await sql.end({ timeout: 5 });
    },
    tickOnce: () => tick(),
  };
}
