import { bootAuditExtraMeta } from "@repo/core";
import { createWorkerRuntime } from "@repo/integrations/worker";
import { kitConfig } from "../../../kit.config.ts";
import { loadWorkerAppEnv } from "./env.ts";

export { loadWorkerAppEnv } from "./env.ts";

/**
 * Worker porte d'entrée — outbox + scheduled + SIGTERM drain.
 * Does not listen on a port.
 */
export async function main(env: NodeJS.ProcessEnv = process.env): Promise<void> {
  loadWorkerAppEnv(env);
  bootAuditExtraMeta(kitConfig.audit.extraMetaKeys);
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
