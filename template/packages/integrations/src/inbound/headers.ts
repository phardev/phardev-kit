/** Whitelist only — Authorization, Cookie, and others are dropped before store. */
export const INBOUND_HEADER_ALLOWLIST = [
  "x-signature",
  "x-webhook-signature",
  "x-hub-signature-256",
  "x-event-id",
  "x-request-id",
  "x-timestamp",
  "x-webhook-timestamp",
  "webhook-id",
  "webhook-timestamp",
  "webhook-signature",
  "content-type",
] as const;

const ALLOW = new Set(
  INBOUND_HEADER_ALLOWLIST.map((h) => h.toLowerCase()),
);

/**
 * Keep only allowlisted headers (lowercased keys).
 * Drops Authorization, Cookie, and any other header.
 */
export function whitelistInboundHeaders(
  headers: Headers | Record<string, string | string[] | undefined>,
): Record<string, string> {
  const out: Record<string, string> = {};
  const entries =
    headers instanceof Headers
      ? [...headers.entries()]
      : Object.entries(headers).flatMap(([k, v]) =>
          v === undefined
            ? []
            : Array.isArray(v)
              ? v.map((one) => [k, one] as const)
              : [[k, v] as const],
        );

  for (const [rawKey, value] of entries) {
    const key = rawKey.toLowerCase();
    if (!ALLOW.has(key)) continue;
    if (typeof value !== "string" || value.length === 0) continue;
    out[key] = value.slice(0, 1024);
  }
  return out;
}
