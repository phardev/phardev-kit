export type TimestampCheckInput = {
  /** Provider timestamp (unix seconds or Date). */
  providerTimestamp: Date | number | string | null | undefined;
  /** Max age in seconds (kit.config integrations.webhookTimestampToleranceSec). */
  toleranceSec: number;
  /**
   * When true, missing timestamp → reject.
   * Set false only for providers that never send a timestamp (document in fiche).
   */
  requiresTimestamp: boolean;
  now?: Date;
};

export class StaleWebhookError extends Error {
  readonly code = "WEBHOOK_STALE";
  constructor() {
    super("webhook timestamp outside tolerance");
    this.name = "StaleWebhookError";
  }
}

export class MissingTimestampError extends Error {
  readonly code = "WEBHOOK_MISSING_TIMESTAMP";
  constructor() {
    super("webhook provider timestamp required but absent");
    this.name = "MissingTimestampError";
  }
}

function isMissingTimestamp(
  value: Date | number | string | null | undefined,
): boolean {
  return value === null || value === undefined || value === "";
}

/**
 * Validates provider timestamp.
 * @throws MissingTimestampError when required and absent
 * @throws StaleWebhookError when present but outside tolerance / unparseable
 */
export function assertWebhookTimestamp(input: TimestampCheckInput): void {
  if (isMissingTimestamp(input.providerTimestamp)) {
    if (input.requiresTimestamp) throw new MissingTimestampError();
    return;
  }
  const ts = parseTimestamp(input.providerTimestamp as Date | number | string);
  if (!ts) throw new StaleWebhookError();
  const now = input.now ?? new Date();
  const ageSec = Math.abs(now.getTime() - ts.getTime()) / 1000;
  if (ageSec > input.toleranceSec) throw new StaleWebhookError();
}

/** @deprecated prefer assertWebhookTimestamp — kept for callers that need boolean. */
export function isWebhookTimestampFresh(input: TimestampCheckInput): boolean {
  try {
    assertWebhookTimestamp(input);
    return true;
  } catch {
    return false;
  }
}

function parseTimestamp(value: Date | number | string): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === "number") {
    const ms = value > 1e12 ? value : value * 1000;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const asNum = Number(value);
  if (Number.isFinite(asNum)) return parseTimestamp(asNum);
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}
