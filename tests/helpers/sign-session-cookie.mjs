/**
 * Mirror better-call signCookieValue (HMAC-SHA-256 + base64).
 * Keeps kit tests free of a direct better-call dependency.
 */
async function signCookieValue(value, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(value),
  );
  const b64 = btoa(String.fromCharCode(...new Uint8Array(sig)));
  return encodeURIComponent(`${value}.${b64}`);
}

/** Build Cookie header for Better Auth signed session_token (__Secure-). */
export async function signedSessionCookieHeader(token, secret) {
  const value = await signCookieValue(token, secret);
  return new Headers({
    cookie: `__Secure-better-auth.session_token=${value}`,
  });
}
