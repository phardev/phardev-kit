import { configureAppRoles } from "@repo/db";

/**
 * Configure app roles for this process (KIT-0020 / ADR-0007).
 * Apps must call this via @repo/core — never import @repo/db (KIT-0003).
 * API / worker: createCore already calls configureAppRoles.
 * Web: apps/web instrumentation → bootWebAppRoles → bootAppRoles.
 * Audit meta extras: bootAuditExtraMeta / createProjectCore (kit-proposal 026).
 */
export function bootAppRoles(roles: readonly string[]): void {
  configureAppRoles(roles);
}
