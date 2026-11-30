/**
 * Next.js instrumentation — validate env + appRoles + activeTheme at boot.
 * No secret defaults (KIT-0012). Theme id in kit.config must resolve or throw
 * (no silent fallback to default) — kit-proposal 010 / #76.
 * Every Node process that touches getVerifiedSession / withTenant must
 * bootstrap roles (web: bootWebAppRoles; API/worker: createCore) — #98.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "edge") return;
  const { loadWebEnv } = await import("./env.ts");
  loadWebEnv();
  const { kitConfig } = await import("../../../kit.config.ts");
  const { bootWebAppRoles } = await import("./boot-app-roles.ts");
  bootWebAppRoles(kitConfig.appRoles);
  const { bootAuditExtraMeta } = await import("@repo/core");
  bootAuditExtraMeta(kitConfig.audit.extraMetaKeys);
  const { assertActiveThemeResolves } = await import(
    // Kit ships this .mjs without ambient types.
    // @ts-expect-error — no declaration for packages/ui/scripts/*.mjs
    "../../../packages/ui/scripts/assert-active-theme.mjs"
  );
  await assertActiveThemeResolves();
}
