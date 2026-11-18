/** Closed list — never invent codes from provider response bodies. */
export const SAFE_OUTBOX_ERROR_CODES = [
  "EXTERNAL_TIMEOUT",
  "NO_HANDLER",
  "NON_RETRIABLE",
  "PROVIDER_REJECT",
  "HTTP_ERROR",
  "PARSE_ERROR",
  "UNKNOWN",
] as const;

export type SafeOutboxErrorCode = (typeof SAFE_OUTBOX_ERROR_CODES)[number];

/** Closed list of error class names allowed in last_error / worker logs. */
export const SAFE_ERROR_NAMES = [
  "Error",
  "TypeError",
  "RangeError",
  "TimeoutError",
  "NonRetriableError",
  "HttpError",
  "BodyLimitExceededError",
  "InvalidSignatureError",
  "StaleWebhookError",
  "MissingTimestampError",
] as const;

const SAFE_CODE_SET = new Set<string>(SAFE_OUTBOX_ERROR_CODES);
const SAFE_NAME_SET = new Set<string>(SAFE_ERROR_NAMES);

export type SanitizeLastErrorInput = {
  /** Error class name only — must be in SAFE_ERROR_NAMES or omitted. */
  name?: string;
  /** Adapter-supplied code; must be in SAFE_OUTBOX_ERROR_CODES or becomes UNKNOWN. */
  code?: string;
  httpStatus?: number;
};

function safeCode(code: string | undefined): SafeOutboxErrorCode {
  if (code && SAFE_CODE_SET.has(code)) return code as SafeOutboxErrorCode;
  return "UNKNOWN";
}

function safeName(name: string | undefined): string {
  if (!name) return "";
  return SAFE_NAME_SET.has(name) ? name : "";
}

/**
 * Mandatory helper for outbox.last_error and worker dead logs.
 * Never stores err.message, response bodies, or free-form text — only safe
 * code + HTTP status + allowlisted error class name.
 */
export function sanitizeLastError(input: SanitizeLastErrorInput): string {
  const code = safeCode(input.code);
  const status =
    typeof input.httpStatus === "number" &&
    Number.isFinite(input.httpStatus) &&
    input.httpStatus >= 100 &&
    input.httpStatus <= 599
      ? String(Math.trunc(input.httpStatus))
      : "";
  const name = safeName(input.name);
  return [code, status, name].filter(Boolean).join(" | ").slice(0, 120);
}

/** Map adapter/thrown codes onto the closed list. */
export function mapToSafeOutboxCode(raw: unknown): SafeOutboxErrorCode {
  if (typeof raw !== "string") return "UNKNOWN";
  if (SAFE_CODE_SET.has(raw)) return raw as SafeOutboxErrorCode;
  if (raw === "WEBHOOK_BAD_SIGNATURE") return "NON_RETRIABLE";
  return "UNKNOWN";
}
