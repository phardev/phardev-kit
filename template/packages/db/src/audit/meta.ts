import { z } from "zod";

/** Closed allowlist — unknown keys rejected (ADR-0008). */
export const AUDIT_META_KEYS = [
  "eventType",
  "subjectFingerprint",
  "keyId",
  "sensitiveColumns",
  "sensitiveRowCount",
  "errorCode",
] as const;

export type AuditMetaKey = (typeof AUDIT_META_KEYS)[number];

export const auditMetaSchema = z
  .object({
    eventType: z.string().min(1).max(64).optional(),
    subjectFingerprint: z.string().min(1).max(128).optional(),
    keyId: z.string().min(1).max(256).optional(),
    sensitiveColumns: z.array(z.string().min(1).max(128)).max(64).optional(),
    sensitiveRowCount: z.number().int().min(0).max(1_000_000).optional(),
    errorCode: z.string().min(1).max(64).optional(),
  })
  .strict();

export type AuditMeta = z.infer<typeof auditMetaSchema>;

export type AuditResult = "allowed" | "denied" | "error";

export type AuditEntry = {
  action: string;
  result: AuditResult;
  actorUserId?: string | null;
  actorOrgId?: string | null;
  resource?: string | null;
  meta?: AuditMeta | undefined;
};

/** Parse and strip empty meta; throws on unknown keys / bad types. */
export function parseAuditMeta(raw: unknown): AuditMeta {
  if (raw === undefined || raw === null) return {};
  return auditMetaSchema.parse(raw);
}
