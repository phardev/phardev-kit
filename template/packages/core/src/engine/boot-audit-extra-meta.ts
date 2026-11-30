import {
  configureAuditExtraMeta,
  type AuditExtraMetaKeySpec,
} from "@repo/db";

/**
 * Configure project audit.meta extras for this process (#107 / 026).
 * Apps must call this via @repo/core — never import @repo/db (KIT-0003).
 * createProjectCore also applies opts.auditExtraMetaKeys when provided;
 * passing `undefined` is a no-op (does not wipe a prior boot).
 */
export function bootAuditExtraMeta(
  specs: Readonly<Record<string, AuditExtraMetaKeySpec>> | undefined,
): void {
  configureAuditExtraMeta(specs);
}
