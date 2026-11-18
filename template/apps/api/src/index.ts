import { createApiApp } from "./create-app.ts";
import { loadApiEnv } from "./env.ts";

export { createApiApp } from "./create-app.ts";
export { loadApiEnv } from "./env.ts";

/** Factory for process entrypoints / tests — does not listen. */
export function createApiFromEnv(env: NodeJS.ProcessEnv = process.env) {
  return createApiApp(loadApiEnv(env));
}
