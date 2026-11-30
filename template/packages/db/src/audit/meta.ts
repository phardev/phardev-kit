import { z } from "zod";
import {
  buildAuditExtraMetaShape,
  type AuditExtraMetaKeySpec,
} from "./extra-meta.ts";

export {
  AUDIT_EXTRA_META_ALLOWED_DATA_CLASSES,
  AUDIT_EXTRA_META_KEY_RE,
  AUDIT_EXTRA_META_MAX_KEYS,
  AuditExtraMetaConfigError,
  auditExtraMetaSpecToZod,
  buildAuditExtraMetaShape,
  type AuditExtraMetaDataClass,
  type AuditExtraMetaKeySpec,
} from "./extra-meta.ts";

/** Closed kit allowlist — unknown keys rejected (ADR-0008). */
export const AUDIT_META_KEYS = [
  "eventType",
  "subjectFingerprint",
  "keyId",
  "sourceKeyId",
  "sourceKeyCounts",
  "sensitiveColumns",
  "sensitiveRowCount",
  "errorCode",
  /** Cross-org admin reads — org UUIDs only, never personal data (#92 / 018). */
  "targetOrgIds",
] as const;

export type AuditMetaKey = (typeof AUDIT_META_KEYS)[number];

/** schema.table or schema.table.column (lowercase identifiers). */
export const AUDIT_RESOURCE_PATTERN =
  /^[a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*(\.[a-z_][a-z0-9_]*)?$/;

export const auditResourceSchema = z
  .string()
  .regex(
    AUDIT_RESOURCE_PATTERN,
    "resource must be schema.table or schema.table.column",
  );

export const auditMetaSchema = z
  .object({
    eventType: z.string().min(1).max(64).optional(),
    subjectFingerprint: z.string().min(1).max(128).optional(),
    keyId: z.string().min(1).max(256).optional(),
    /** Previous envelope keyId when rotating (legacy single-id). */
    sourceKeyId: z.string().min(1).max(256).optional(),
    /** source keyId → rows rewritten in this batch (crypto.reencrypt_batch). */
    sourceKeyCounts: z
      .record(z.string().min(1).max(256), z.number().int().min(0).max(1_000_000))
      .optional(),
    sensitiveColumns: z.array(z.string().min(1).max(128)).max(64).optional(),
    sensitiveRowCount: z.number().int().min(0).max(1_000_000).optional(),
    errorCode: z.string().min(1).max(64).optional(),
    /** Target organization UUIDs for cross-org admin reads (bounded, unique). */
    targetOrgIds: z
      .array(z.string().uuid())
      .max(64)
      .refine((ids) => new Set(ids).size === ids.length, {
        message: "targetOrgIds must not contain duplicates",
      })
      .optional(),
  })
  .strict();

export type AuditMeta = z.infer<typeof auditMetaSchema>;

export type AuditResult = "allowed" | "denied" | "error";

export type AuditEntry = {
  action: string;
  result: AuditResult;
  actorUserId?: string | null;
  actorOrgId?: string | null;
  resource?: string | null | undefined;
  meta?: AuditMeta | undefined;
};

/** Effective schema = kit allowlist (+ optional project extras). */
let effectiveAuditMetaSchema: z.ZodType = auditMetaSchema;

/**
 * Register project-only optional meta keys (kit-proposal 026 / #107).
 * Call once at process boot (createProjectCore / bootAuditExtraMeta).
 * - `undefined` = no-op (keeps the current allowlist — never wipe a prior boot).
 * - `null` or `{}` = reset to kit-only allowlist.
 * - non-empty object = replace project extras with these specs.
 */
export function configureAuditExtraMeta(
  specs: Readonly<Record<string, AuditExtraMetaKeySpec>> | undefined | null,
): void {
  if (specs === undefined) {
    return;
  }
  if (specs === null || Object.keys(specs).length === 0) {
    effectiveAuditMetaSchema = auditMetaSchema;
    return;
  }
  const shape = buildAuditExtraMetaShape(specs, AUDIT_META_KEYS);
  effectiveAuditMetaSchema = auditMetaSchema.extend(shape).strict();
}

/** Reset configuration (tests only). */
export function resetAuditExtraMetaForTests(): void {
  effectiveAuditMetaSchema = auditMetaSchema;
}

export function parseAuditResource(
  raw: string | null | undefined,
): string | null {
  if (raw === undefined || raw === null || raw === "") return null;
  return auditResourceSchema.parse(raw);
}

/** Parse and strip empty meta; throws on unknown keys / bad types. */
export function parseAuditMeta(raw: unknown): AuditMeta {
  if (raw === undefined || raw === null) return {};
  return effectiveAuditMetaSchema.parse(raw) as AuditMeta;
}
