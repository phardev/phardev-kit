import { createHmac, timingSafeEqual } from "node:crypto";

export type VerifySignatureInput = {
  rawBody: string | Uint8Array;
  signatureHeader: string | null | undefined;
  secret: string;
  /** Prefix like "sha256=" (Stripe/GitHub style). Empty = raw hex. */
  prefix?: string;
};

/** HMAC-SHA256 hex compare — timing-safe. */
export function verifyHmacSha256(input: VerifySignatureInput): boolean {
  const { rawBody, signatureHeader, secret } = input;
  if (!signatureHeader || !secret) return false;
  const prefix = input.prefix ?? "sha256=";
  let provided = signatureHeader.trim();
  if (prefix && provided.startsWith(prefix)) {
    provided = provided.slice(prefix.length);
  }
  const body =
    typeof rawBody === "string" ? Buffer.from(rawBody, "utf8") : Buffer.from(rawBody);
  const expected = createHmac("sha256", secret).update(body).digest("hex");
  try {
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(provided, "utf8");
    if (a.byteLength !== b.byteLength) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
