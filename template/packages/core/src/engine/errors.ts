/** Neutral typed errors — no internal / SQL / stack leakage in messages. */

export class ValidationError extends Error {
  readonly code = "VALIDATION" as const;
  constructor(message = "Invalid input") {
    super(message);
    this.name = "ValidationError";
  }
}

export class ForbiddenError extends Error {
  readonly code = "FORBIDDEN" as const;
  constructor(message = "Forbidden") {
    super(message);
    this.name = "ForbiddenError";
  }
}

/** Other tenant or missing resource — never ForbiddenError (existence leak). */
export class NotFoundError extends Error {
  readonly code = "NOT_FOUND" as const;
  constructor(message = "Not found") {
    super(message);
    this.name = "NotFoundError";
  }
}

/**
 * Action / route deadline exceeded — clean client error (not a 500).
 * Does not cancel in-flight SQL; Postgres transaction_timeout is the abort net (N-03 / #96).
 */
export class TimeoutError extends Error {
  readonly code = "TIMEOUT" as const;
  readonly status = 504 as const;
  constructor(message = "Request timed out") {
    super(message);
    this.name = "TimeoutError";
  }
}

export function isTimeoutError(err: unknown): err is TimeoutError {
  return err instanceof TimeoutError;
}
