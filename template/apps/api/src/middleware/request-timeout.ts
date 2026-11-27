import type { MiddlewareHandler } from "hono";
import { raceWithTimeout } from "@repo/core";

/**
 * Optional route-level wall-clock deadline (N-03 / #94).
 * Races `next()` only — does not cancel in-flight SQL (transaction_timeout does).
 */
export function createRequestTimeoutMiddleware(
  timeoutMs: number,
): MiddlewareHandler {
  return async (_c, next) => {
    await raceWithTimeout(next(), timeoutMs);
  };
}
