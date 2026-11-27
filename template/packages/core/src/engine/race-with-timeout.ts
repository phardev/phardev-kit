import { TimeoutError } from "./errors.ts";

/**
 * Resolves with the work result or rejects TimeoutError.
 * Does not abort the underlying promise (SQL needs transaction_timeout / statement_timeout).
 */
export function raceWithTimeout<T>(
  work: Promise<T>,
  timeoutMs: number,
): Promise<T> {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new Error("timeoutMs must be a positive finite number");
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new TimeoutError());
    }, timeoutMs);
  });
  return Promise.race([work, timeoutPromise]).finally(() => {
    if (timer !== undefined) clearTimeout(timer);
  });
}
