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
