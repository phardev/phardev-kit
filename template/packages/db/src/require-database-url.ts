/**
 * Resolve DATABASE_URL with no secret default (KIT-0012 / AGENTS-core rule 11).
 * Call only when connecting (createDb / drizzle-kit credentials getter) — never at module import.
 */
export type EnvMap = { readonly [key: string]: string | undefined };

/** Read process.env at call time without depending on @types/node. */
export function readProcessEnv(): EnvMap {
  const proc = (globalThis as { process?: { env?: EnvMap } }).process;
  return proc?.env ?? {};
}

export function requireDatabaseUrl(env: EnvMap = readProcessEnv()): string {
  const url = env["DATABASE_URL"];
  if (url === undefined || url === "") {
    throw new Error(
      "DATABASE_URL is required at startup (no default — KIT-0012 / AGENTS-core rule 11)",
    );
  }
  return url;
}
