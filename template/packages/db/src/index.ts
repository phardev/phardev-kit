export {
  ADMIN_APP_ROLE,
  assertAdminRoleSession,
  assertTenantContext,
  assertTenantSession,
  createDb,
  TenantContextError,
  withAdminRole,
  withTenant,
  withTenantFromSession,
} from "./client.ts";
export type {
  CreateDbOptions,
  Sql,
  TenantSessionFields,
  TransactionSql,
  VerifiedSession,
} from "./client.ts";
export { classify } from "./classification.ts";
export {
  allowFloat,
  hashedToken,
  justifiedIndex,
  money,
  nullable,
  orgId,
  pkUuidV7,
  timestamps,
} from "./columns.ts";
export {
  defineSchemaTable,
  defineTable,
  transferColumnMeta,
} from "./define-table.ts";
export {
  evaluateTenantRlsCatalog,
  TENANT_RLS_CATALOG_SQL,
} from "./assert-tenant-rls-catalog.ts";
export { formatLintIssues, lintSchema } from "./lint-schema.ts";
export {
  getClassification,
  getFloatReason,
  getIndexJustification,
  getMoneyKind,
  getNullableReason,
  hasForceRls,
  isDefinedTable,
  isHashedToken,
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
  enableForceRls,
  enableRlsSql,
  forceRlsSql,
  ingestInsertPolicy,
  requireForceRls,
  sessionUserSql,
  tenantIsolationPolicy,
  tenantOrgSql,
  workerAllTenantsPolicy,
} from "./rls.ts";
export {
  assertSqlIdent,
  quoteSqlIdent,
  SqlIdentError,
} from "./sql-ident.ts";
export {
  assertSessionRoleSource,
  ROLE_LOOKUP_ORG_GUC,
  sessionRoleSourceGrantSql,
  SessionRoleSourceConfigError,
  type SessionRoleSource,
} from "./session-role-source.ts";
export { requireDatabaseUrl } from "./require-database-url.ts";
export { isTenantTable } from "./tenant-table.ts";
export {
  listRegisteredTables,
  resetRegisteredTablesForTests,
} from "./table-registry.ts";
export { ensureClassificationRegistry } from "./ensure-classification-registry.ts";
export { createLogger } from "./logger/create-logger.ts";
export { redactionPathsFromTables } from "./logger/redaction-paths.ts";
export {
  rgpdPersonalColumnsFromTables,
  type RgpdPersonalColumn,
  type RgpdPersonalDataClass,
} from "./rgpd/personal-columns.ts";
export {
  analyticsSchema,
  analyticsWorkerRun,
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
  externalRef,
  importSchema,
  inboundEvent,
  organization,
  outbox,
  refSchema,
  syncCursor,
} from "./schema.ts";
export * as authTables from "./schemas/auth-tables.ts";
export {
  AUTH_BACKUP_REENCRYPT_TARGET,
  WORKER_REENCRYPT_TARGETS,
  createAwsKmsKeyProvider,
  createEnvelopeCrypto,
  createLocalKeyProvider,
  createSensitiveCrypto,
  createSensitiveReadCollector,
  fieldAad,
  generateMasterKeyBase64,
  localKeyProviderFromEnv,
  loadEncryptionKeysFromEnv,
  keyProviderFromEncryptionKeysEnv,
  keyProviderFromEnvSource,
  encryptionKeysEnvSchema,
  parseMasterKeyBase64,
  parsePreviousKeysEnv,
  runReencryptBatch,
  UnknownCryptoKeyIdError,
  InvalidEncryptionKeysEnvError,
  DEFAULT_LOCAL_KEY_ID,
  type EncryptionKeysEnv,
  type KeyProvider,
  type ReencryptTarget,
  type SensitiveCrypto,
  type SensitiveFieldRef,
  type SensitiveReadCollector,
  type SensitiveReadSummary,
} from "./crypto/index.ts";
export {
  AUDIT_EXTRA_META_ALLOWED_DATA_CLASSES,
  AUDIT_EXTRA_META_KEY_RE,
  AUDIT_EXTRA_META_MAX_KEYS,
  AUDIT_META_KEYS,
  AUDIT_RESOURCE_PATTERN,
  AuditExtraMetaConfigError,
  auditResourceSchema,
  configureAuditExtraMeta,
  createAuditWriter,
  insertAuditLog,
  parseAuditMeta,
  parseAuditResource,
  resetAuditExtraMetaForTests,
  type AuditEntry,
  type AuditExtraMetaDataClass,
  type AuditExtraMetaKeySpec,
  type AuditResult,
  type AuditWriter,
} from "./audit/index.ts";
