import {
  keyProviderFromEncryptionKeysEnv,
  loadEncryptionKeysFromEnv,
  type EncryptionKeysEnv,
  type KeyProvider,
} from "@repo/db";
import { z } from "zod";

const projectOnlySchema = z.object({
  DATABASE_URL: z.string().min(1),
});

export type ProjectEnv = z.infer<typeof projectOnlySchema> & EncryptionKeysEnv;

/** Validate project/core wiring secrets — no defaults for secrets (KIT-0012). */
export function loadProjectEnv(
  source: NodeJS.ProcessEnv = process.env,
): ProjectEnv {
  const parsed = projectOnlySchema.safeParse(source);
  if (!parsed.success) {
    const keys = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`project env invalid or missing: ${keys}`);
  }
  const encryption = loadEncryptionKeysFromEnv(source);
  return { ...parsed.data, ...encryption };
}

export function keyProviderFromProjectEnv(env: EncryptionKeysEnv): KeyProvider {
  return keyProviderFromEncryptionKeysEnv(env);
}
