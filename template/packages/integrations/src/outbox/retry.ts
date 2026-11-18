/** Exponential backoff: base * factor^(attempt-1), capped (Lot 6 plan). */
export type RetryPolicy = {
  maxAttempts: number;
  baseDelayMs: number;
  factor: number;
  maxDelayMs: number;
};

export const DEFAULT_RETRY_POLICY: RetryPolicy = {
  maxAttempts: 8,
  baseDelayMs: 1_000,
  factor: 5,
  maxDelayMs: 6 * 60 * 60 * 1_000,
};

/** Delay before the next attempt after `attempts` failures (1-based count). */
export function nextDelayMs(attempts: number, policy: RetryPolicy): number {
  const n = Math.max(1, attempts);
  const raw = policy.baseDelayMs * policy.factor ** (n - 1);
  return Math.min(raw, policy.maxDelayMs);
}

export function nextAttemptAt(
  attempts: number,
  policy: RetryPolicy,
  now = new Date(),
): Date {
  return new Date(now.getTime() + nextDelayMs(attempts, policy));
}
