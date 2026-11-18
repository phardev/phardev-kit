import { createWorkerRuntime } from "@repo/integrations/worker";
import { loadWorkerAppEnv } from "./env.ts";

export { loadWorkerAppEnv } from "./env.ts";

/**
 * Worker porte d'entrée — outbox + scheduled + SIGTERM drain.
 * Does not listen on a port.
 */
export async function main(env: NodeJS.ProcessEnv = process.env): Promise<void> {
  loadWorkerAppEnv(env);
  const runtime = createWorkerRuntime({ env });
  await runtime.start();

  const shutdown = async () => {
    await runtime.stop();
    process.exit(0);
  };
  process.once("SIGTERM", () => {
    void shutdown();
  });
  process.once("SIGINT", () => {
    void shutdown();
  });
}

export type { WorkerRuntime } from "@repo/integrations/worker";
