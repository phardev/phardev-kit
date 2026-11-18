import { parseMasterKeyBase64 } from "@repo/db";
import { z } from "zod";

const projectEnvSchema = z.object({
  DATABASE_URL: z.string().min(1),
  AUTH_FIELD_ENCRYPTION_KEY: z.string().min(1),
});

export type ProjectEnv = z.infer<typeof projectEnvSchema>;

/** Validate project/core wiring secrets — no defaults (KIT-0012). */
export function loadProjectEnv(
  source: NodeJS.ProcessEnv = process.env,
): ProjectEnv {
  const parsed = projectEnvSchema.safeParse(source);
  if (!parsed.success) {
    const keys = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`project env invalid or missing: ${keys}`);
  }
  try {
    parseMasterKeyBase64(parsed.data.AUTH_FIELD_ENCRYPTION_KEY);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "invalid master key";
    throw new Error(`AUTH_FIELD_ENCRYPTION_KEY: ${msg}`);
  }
  return parsed.data;
}
