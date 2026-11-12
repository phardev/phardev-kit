import { ValidationError } from "./errors.ts";

export const DEFAULT_MAX_INPUT_BYTES = 65_536;

/** Reject oversized payloads before permission / parse (KIT-0016). */
export function assertInputSize(rawInput: unknown, maxBytes: number): void {
  let encoded: string;
  try {
    encoded = JSON.stringify(rawInput) ?? "null";
  } catch {
    throw new ValidationError("Invalid input");
  }
  if (new TextEncoder().encode(encoded).byteLength > maxBytes) {
    throw new ValidationError("Invalid input");
  }
}
