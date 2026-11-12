export {
  assertTenantContext,
  createDb,
  TenantContextError,
  withTenant,
} from "./client.ts";
export type {
  CreateDbOptions,
  Sql,
  TransactionSql,
  WithTenantFn,
} from "./client.ts";
export { classify } from "./classification.ts";
export { nullable, orgId, pkUuidV7, timestamps } from "./columns.ts";
export {
  defineSchemaTable,
  defineTable,
  transferColumnMeta,
} from "./define-table.ts";
export {
  evaluateTenantRlsCatalog,
  TENANT_RLS_CATALOG_SQL,
  type TenantRlsCatalogIssue,
  type TenantRlsCatalogResult,
} from "./assert-tenant-rls-catalog.ts";
export {
  formatLintIssues,
  lintSchema,
  type LintIssue,
  type LintResult,
} from "./lint-schema.ts";
export {
  getClassification,
  getNullableReason,
  hasForceRls,
  isDefinedTable,
  isPkUuidV7,
  markForceRls,
  markPkUuidV7,
  type DataClass,
} from "./meta.ts";
export {
  AppRolesConfigError,
  configureAppRoles,
  getAppRoles,
  isAppRole,
  resetAppRolesForTests,
} from "./roles.ts";
export {
  enableRlsSql,
  forceRlsSql,
  requireForceRls,
  tenantIsolationPolicy,
  tenantOrgSql,
} from "./rls.ts";
export { requireDatabaseUrl } from "./require-database-url.ts";
export {
  analyticsSchema,
  appSchema,
  auditSchema,
  authAccount,
  authInvitation,
  authMember,
  authSchema,
  authSession,
  authTwoFactor,
  authUser,
  authVerification,
  authRateLimit,
  authLoginLockout,
  importSchema,
  organization,
  refSchema,
} from "./schema.ts";
export * as authTables from "./schemas/auth-tables.ts";
