import { createHmac } from "node:crypto";

/**
 * TOTP matching @better-auth/utils/otp createOTP(secret).totp()
 * (UTF-8 secret bytes, SHA-1, 30s, 6 digits).
 * @param {string} secret
 * @param {number} [atMs]
 */
export function totpCode(secret, atMs = Date.now()) {
  const counter = Math.floor(atMs / 1000 / 30);
  const buf = Buffer.alloc(8);
  buf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  buf.writeUInt32BE(counter & 0xffffffff, 4);
  const hmac = createHmac("sha1", Buffer.from(secret, "utf8"))
    .update(buf)
    .digest();
  const offset = hmac[hmac.length - 1] & 0xf;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, "0");
}
