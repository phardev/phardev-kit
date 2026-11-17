export type TimestampCheckInput = {
  /** Provider timestamp (unix seconds or Date). */
  providerTimestamp: Date | number | string | null | undefined;
  /** Max age in seconds (kit.config integrations.webhookTimestampToleranceSec). */
  toleranceSec: number;
  now?: Date;
};

export class StaleWebhookError extends Error {
  readonly code = "WEBHOOK_STALE";
  constructor() {
    super("webhook timestamp outside tolerance");
    this.name = "StaleWebhookError";
  }
}

/** Returns false when no timestamp provided (provider does not send one). */
export function isWebhookTimestampFresh(input: TimestampCheckInput): boolean {
  if (
    input.providerTimestamp === null ||
    input.providerTimestamp === undefined ||
    input.providerTimestamp === ""
  ) {
    return true;
  }
  const ts = parseTimestamp(input.providerTimestamp);
  if (!ts) return false;
  const now = input.now ?? new Date();
  const ageSec = Math.abs(now.getTime() - ts.getTime()) / 1000;
  return ageSec <= input.toleranceSec;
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
