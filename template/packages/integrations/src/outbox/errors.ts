/** Adapter declares the failure must not be retried → outbox status dead. */
export class NonRetriableError extends Error {
  readonly code: string;
  readonly httpStatus?: number;
  readonly retriable = false as const;

  constructor(
    message: string,
    opts: { code?: string; httpStatus?: number } = {},
  ) {
    super(message);
    this.name = "NonRetriableError";
    this.code = opts.code ?? "NON_RETRIABLE";
    if (opts.httpStatus !== undefined) this.httpStatus = opts.httpStatus;
  }
}

export function isNonRetriable(err: unknown): err is NonRetriableError {
  return (
    err instanceof NonRetriableError ||
    (typeof err === "object" &&
      err !== null &&
      "retriable" in err &&
      (err as { retriable: unknown }).retriable === false)
  );
}
