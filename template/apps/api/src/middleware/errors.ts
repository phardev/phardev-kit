import type { ErrorHandler } from "hono";
import {
  ForbiddenError,
  NotFoundError,
  TimeoutError,
  ValidationError,
} from "@repo/core";

/** Neutral error bodies — no stack, no internal detail. */
export const neutralErrorHandler: ErrorHandler = (err, c) => {
  if (err instanceof ValidationError) {
    return c.json({ error: "Invalid request" }, 400);
  }
  if (err instanceof ForbiddenError) {
    return c.json({ error: "Forbidden" }, 403);
  }
  if (err instanceof NotFoundError) {
    return c.json({ error: "Not found" }, 404);
  }
  if (err instanceof TimeoutError) {
    return c.json({ error: "Request timed out" }, 504);
  }
  return c.json({ error: "Internal error" }, 500);
};
