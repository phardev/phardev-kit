import { z } from "zod";

/** Closed allowlist — unknown keys rejected (ADR-0008). */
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

export function parseAuditResource(
  raw: string | null | undefined,
): string | null {
  if (raw === undefined || raw === null || raw === "") return null;
  return auditResourceSchema.parse(raw);
}

/** Parse and strip empty meta; throws on unknown keys / bad types. */
export function parseAuditMeta(raw: unknown): AuditMeta {
  if (raw === undefined || raw === null) return {};
  return auditMetaSchema.parse(raw);
}
