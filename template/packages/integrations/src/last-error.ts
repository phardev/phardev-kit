const MAX_MESSAGE = 200;

export type SanitizeLastErrorInput = {
  code?: string;
  httpStatus?: number;
  message?: string;
};

/** Strip C0 controls + DEL without a control-character regex (eslint). */
function stripControls(value: string): string {
  let out = "";
  for (const ch of value) {
    const cp = ch.codePointAt(0) ?? 0;
    out += cp < 32 || cp === 127 ? " " : ch;
  }
  return out;
}

/**
 * Mandatory helper for outbox.last_error — never store raw response bodies.
 * Keeps code + HTTP status + truncated cleaned message only.
 */
export function sanitizeLastError(input: SanitizeLastErrorInput): string {
  const code = (input.code ?? "error").replace(/[^\w.-]/g, "").slice(0, 64);
  const status =
    typeof input.httpStatus === "number" &&
    Number.isFinite(input.httpStatus) &&
    input.httpStatus >= 100 &&
    input.httpStatus <= 599
      ? String(Math.trunc(input.httpStatus))
      : "";
  const cleaned = stripControls(input.message ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_MESSAGE);
  return [code, status, cleaned].filter(Boolean).join(" | ").slice(0, 280);
}
