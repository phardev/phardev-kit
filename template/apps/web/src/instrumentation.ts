/**
 * Next.js instrumentation — validate env when the server process starts.
 * No secret defaults (KIT-0012).
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "edge") return;
  const { loadWebEnv } = await import("./env.ts");
  loadWebEnv();
}
