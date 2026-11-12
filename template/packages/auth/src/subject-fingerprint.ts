import { createHmac } from "node:crypto";
import { parseMasterKeyBase64 } from "@repo/db";

/** HMAC-SHA256 fingerprint of an attempted identifier — never store the raw value. */
export function subjectFingerprint(
  hmacKeyBase64: string,
  subject: string,
): string {
  const key = parseMasterKeyBase64(hmacKeyBase64);
  return createHmac("sha256", key)
    .update(subject, "utf8")
    .digest("base64url")
    .slice(0, 32);
}
