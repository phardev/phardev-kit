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
export { isTenantTable } from "./tenant-table.ts";
export { createLogger } from "./logger/create-logger.ts";
export { redactionPathsFromTables } from "./logger/redaction-paths.ts";
export {
  analyticsSchema,
  appSchema,
  auditLog,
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
export {
  createAwsKmsKeyProvider,
  createLocalKeyProvider,
  createSensitiveCrypto,
  createSensitiveReadCollector,
  fieldAad,
  generateMasterKeyBase64,
  parseMasterKeyBase64,
  type KeyProvider,
  type SensitiveCrypto,
  type SensitiveFieldRef,
  type SensitiveReadCollector,
  type SensitiveReadSummary,
} from "./crypto/index.ts";
export {
  AUDIT_META_KEYS,
  createAuditWriter,
  parseAuditMeta,
  type AuditEntry,
  type AuditWriter,
} from "./audit/index.ts";
