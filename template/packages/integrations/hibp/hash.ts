import { createHash } from "node:crypto";

/** SHA-1 hex uppercase — only the first 5 chars leave the process (k-anonymity). */
export function sha1HexUpper(password: string): string {
  return createHash("sha1").update(password, "utf8").digest("hex").toUpperCase();
}

export function hibpPrefixAndSuffix(sha1Hex: string): {
  prefix: string;
  suffix: string;
} {
  const hex = sha1Hex.toUpperCase();
  return { prefix: hex.slice(0, 5), suffix: hex.slice(5) };
}
