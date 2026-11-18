import { z } from "zod";

const apiEnvSchema = z.object({
  DATABASE_URL: z.string().min(1),
  AUTH_DATABASE_URL: z.string().min(1),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),
  AUTH_FIELD_ENCRYPTION_KEY: z.string().min(1),
  /** Comma-separated origins — required, no default (KIT-0012 / Lot 6). */
  CORS_ORIGINS: z.string().min(1),
  API_BODY_LIMIT_BYTES: z.coerce.number().int().positive().default(65_536),
  API_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(120),
  API_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  /** Optional webhook ingress (Lot 6). */
  INGEST_DATABASE_URL: z.string().min(1).optional(),
  WEBHOOK_PROBE_SECRET: z.string().min(1).optional(),
  WEBHOOK_TIMESTAMP_TOLERANCE_SEC: z.coerce
    .number()
    .int()
    .positive()
    .default(300),
});

export type ApiEnv = z.infer<typeof apiEnvSchema> & {
  corsOrigins: string[];
};

/** Parse API env. CORS_ORIGINS has no fallback list. */
export function loadApiEnv(source: NodeJS.ProcessEnv = process.env): ApiEnv {
  const parsed = apiEnvSchema.safeParse(source);
  if (!parsed.success) {
    const keys = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`api env invalid or missing: ${keys}`);
  }
  const corsOrigins = parsed.data.CORS_ORIGINS.split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  if (corsOrigins.length === 0) {
    throw new Error("api env invalid or missing: CORS_ORIGINS");
  }
  return { ...parsed.data, corsOrigins };
}
