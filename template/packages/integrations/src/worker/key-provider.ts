import {
  keyProviderFromEnvSource,
  type KeyProvider,
} from "@repo/db";

/** Resolve LocalKeyProvider from AUTH_FIELD_ENCRYPTION_* when present. */
export function resolveWorkerKeyProvider(
  source: NodeJS.ProcessEnv,
  override?: KeyProvider,
): KeyProvider | undefined {
  if (override) return override;
  if (!source.AUTH_FIELD_ENCRYPTION_KEY?.trim()) return undefined;
  return keyProviderFromEnvSource(source);
}
