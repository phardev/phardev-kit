import { bootAppRoles } from "@repo/core";

/**
 * Web process boot — call once from instrumentation (Node only, not Edge)
 * before getVerifiedSession / withTenant. Pass kitConfig.appRoles.
 * Does not import @repo/db (KIT-0003).
 */
export function bootWebAppRoles(appRoles: readonly string[]): void {
  bootAppRoles(appRoles);
}
