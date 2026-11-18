import type { Cookie } from "@playwright/test";

export function parseSetCookie(header: string): Cookie | null {
  const [pair, ...attrs] = header.split(";");
  if (!pair) return null;
  const eq = pair.indexOf("=");
  if (eq < 0) return null;
  const name = pair.slice(0, eq).trim();
  const value = pair.slice(eq + 1).trim();
  const cookie: Cookie = {
    name,
    value,
    domain: "127.0.0.1",
    path: "/",
    sameSite: "Lax",
    secure: false,
    httpOnly: false,
    expires: -1,
  };
  for (const raw of attrs) {
    const a = raw.trim();
    const low = a.toLowerCase();
    if (low === "httponly") cookie.httpOnly = true;
    else if (low.startsWith("path=")) cookie.path = a.slice(5);
    else if (low.startsWith("samesite=")) {
      const v = a.slice(9).toLowerCase();
      if (v === "lax" || v === "strict" || v === "none") cookie.sameSite = v === "lax" ? "Lax" : v === "strict" ? "Strict" : "None";
    }
  }
  return cookie;
}
