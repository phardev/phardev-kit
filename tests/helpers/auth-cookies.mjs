/**
 * Turn Set-Cookie header value(s) into a Cookie request header.
 * @param {Headers} headers
 */
export function cookieHeaderFromSetCookie(headers) {
  const raw =
    typeof headers.getSetCookie === "function"
      ? headers.getSetCookie()
      : [headers.get("set-cookie")].filter(Boolean);
  const parts = [];
  for (const line of raw) {
    if (!line) continue;
    const pair = line.split(";")[0]?.trim();
    if (pair) parts.push(pair);
  }
  return parts.join("; ");
}

/**
 * @param {Headers} setCookieHeaders
 * @param {Headers} [extra]
 */
export function headersWithCookies(setCookieHeaders, extra = new Headers()) {
  const cookie = cookieHeaderFromSetCookie(setCookieHeaders);
  const out = new Headers(extra);
  if (cookie) out.set("cookie", cookie);
  return out;
}
