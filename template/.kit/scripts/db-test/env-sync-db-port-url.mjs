/**
 * Replace the host port in a postgres:// URL; keep user/password/db/query.
 * @param {string} raw
 * @param {string} port
 */
export function rewritePostgresUrlPort(raw, port) {
  const trimmed = raw.trim();
  if (!trimmed) return raw;
  try {
    const normalized = trimmed.replace(/^postgres(ql)?:/i, "http:");
    const u = new URL(normalized);
    if (!u.hostname) return raw;
    u.port = String(port);
    const scheme = trimmed.match(/^(postgres(?:ql)?)/i)?.[1] ?? "postgres";
    return `${scheme}:${u.toString().slice("http:".length)}`;
  } catch {
    return raw;
  }
}
