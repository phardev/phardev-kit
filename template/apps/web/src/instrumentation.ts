/**
 * Next.js instrumentation — validate env + activeTheme when the server starts.
 * No secret defaults (KIT-0012). Theme id in kit.config must resolve or throw
 * (no silent fallback to default) — kit-proposal 010 / #76.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "edge") return;
  const { loadWebEnv } = await import("./env.ts");
  loadWebEnv();
  const { assertActiveThemeResolves } = await import(
    "../../../packages/ui/scripts/assert-active-theme.mjs"
  );
  await assertActiveThemeResolves();
}
