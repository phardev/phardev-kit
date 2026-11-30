/**
 * Project extension for audit.meta allowlist (#107 / kit-proposal 026).
 * Kit keys stay in meta.ts; projects register bounded optional keys at boot.
 * Never PII in meta (ADR-0008).
 */
import { z } from "zod";

export const AUDIT_EXTRA_META_MAX_KEYS = 32;
export const AUDIT_EXTRA_META_KEY_RE = /^[a-z][a-zA-Z0-9]{0,63}$/;

export type AuditExtraMetaKeySpec =
  | { type: "string"; max?: number }
  | { type: "uuid" }
  | { type: "uuid[]"; maxItems?: number }
  | { type: "int"; min?: number; max?: number }
  | { type: "string[]"; maxItems?: number; maxLen?: number };

export class AuditExtraMetaConfigError extends Error {
  readonly code = "AUDIT_EXTRA_META_CONFIG";
  constructor(message: string) {
    super(message);
    this.name = "AuditExtraMetaConfigError";
  }
}

/**
 * @param {AuditExtraMetaKeySpec} spec
 * @returns {z.ZodTypeAny}
 */
export function auditExtraMetaSpecToZod(spec: AuditExtraMetaKeySpec): z.ZodTypeAny {
  switch (spec.type) {
    case "string": {
      const max = spec.max ?? 256;
      if (!Number.isInteger(max) || max < 1 || max > 4096) {
        throw new AuditExtraMetaConfigError(
          `audit.extraMetaKeys string.max must be 1–4096 (got ${max})`,
        );
      }
      return z.string().min(1).max(max);
    }
    case "uuid":
      return z.string().uuid();
    case "uuid[]": {
      const maxItems = spec.maxItems ?? 64;
      if (!Number.isInteger(maxItems) || maxItems < 1 || maxItems > 256) {
        throw new AuditExtraMetaConfigError(
          `audit.extraMetaKeys uuid[].maxItems must be 1–256 (got ${maxItems})`,
        );
      }
      return z
        .array(z.string().uuid())
        .max(maxItems)
        .refine((ids) => new Set(ids).size === ids.length, {
          message: "uuid[] must not contain duplicates",
        });
    }
    case "int": {
      const min = spec.min ?? 0;
      const max = spec.max ?? 1_000_000;
      if (!Number.isInteger(min) || !Number.isInteger(max) || min > max) {
        throw new AuditExtraMetaConfigError(
          `audit.extraMetaKeys int min/max invalid (${min}, ${max})`,
        );
      }
      return z.number().int().min(min).max(max);
    }
    case "string[]": {
      const maxItems = spec.maxItems ?? 64;
      const maxLen = spec.maxLen ?? 128;
      if (!Number.isInteger(maxItems) || maxItems < 1 || maxItems > 256) {
        throw new AuditExtraMetaConfigError(
          `audit.extraMetaKeys string[].maxItems must be 1–256 (got ${maxItems})`,
        );
      }
      if (!Number.isInteger(maxLen) || maxLen < 1 || maxLen > 4096) {
        throw new AuditExtraMetaConfigError(
          `audit.extraMetaKeys string[].maxLen must be 1–4096 (got ${maxLen})`,
        );
      }
      return z.array(z.string().min(1).max(maxLen)).max(maxItems);
    }
    default: {
      const _exhaustive: never = spec;
      throw new AuditExtraMetaConfigError(
        `audit.extraMetaKeys unknown type: ${JSON.stringify(_exhaustive)}`,
      );
    }
  }
}

/**
 * Validate specs and build a Zod raw shape (all keys optional).
 * @param {Readonly<Record<string, AuditExtraMetaKeySpec>>} specs
 * @param {readonly string[]} reservedKitKeys
 */
export function buildAuditExtraMetaShape(
  specs: Readonly<Record<string, AuditExtraMetaKeySpec>>,
  reservedKitKeys: readonly string[],
): z.ZodRawShape {
  const entries = Object.entries(specs);
  if (entries.length > AUDIT_EXTRA_META_MAX_KEYS) {
    throw new AuditExtraMetaConfigError(
      `audit.extraMetaKeys: at most ${AUDIT_EXTRA_META_MAX_KEYS} keys (got ${entries.length})`,
    );
  }
  const reserved = new Set(reservedKitKeys);
  // Mutable bag — ZodRawShape is Readonly in Zod 4 (index signature write forbidden).
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const [key, spec] of entries) {
    if (!AUDIT_EXTRA_META_KEY_RE.test(key)) {
      throw new AuditExtraMetaConfigError(
        `audit.extraMetaKeys: invalid key ${JSON.stringify(key)} (expected /^[a-z][a-zA-Z0-9]{0,63}$/)`,
      );
    }
    if (reserved.has(key)) {
      throw new AuditExtraMetaConfigError(
        `audit.extraMetaKeys: ${JSON.stringify(key)} collides with a kit AUDIT_META_KEYS entry`,
      );
    }
    if (spec == null || typeof spec !== "object" || !("type" in spec)) {
      throw new AuditExtraMetaConfigError(
        `audit.extraMetaKeys.${key}: missing type`,
      );
    }
    shape[key] = auditExtraMetaSpecToZod(spec).optional();
  }
  return shape;
}
