import {
  createDb,
  createSensitiveCrypto,
  createSensitiveReadCollector,
  localKeyProviderFromEnv,
  type KeyProvider,
  type Sql,
} from "@repo/db";
import { z } from "zod";
import {
  receiveWebhook,
  type ReceiveWebhookInput,
  type ReceiveWebhookResult,
} from "../inbound/receive.ts";

const ingestEnvSchema = z.object({
  INGEST_DATABASE_URL: z.string().min(1),
  AUTH_FIELD_ENCRYPTION_KEY: z.string().min(1),
  AUTH_FIELD_ENCRYPTION_KEY_ID: z.string().min(1).optional(),
  AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS: z.string().optional(),
});

export type CreateIngestOptions = {
  env?: NodeJS.ProcessEnv;
  sql?: Sql;
  keyProvider?: KeyProvider;
};

export type IngestFacade = {
  receiveWebhook: (
    input: Omit<ReceiveWebhookInput, "toleranceSec" | "requiresTimestamp"> & {
      toleranceSec?: number;
      /** Default true — set false only for providers without timestamps (document in fiche). */
      requiresTimestamp?: boolean;
    },
  ) => Promise<ReceiveWebhookResult>;
  close: () => Promise<void>;
};

/**
 * Webhook store façade — apps/api never imports @repo/db (KIT-0003).
 * Connects as ingest (INSERT-only on inbound_event).
 */
export function createIngest(opts: CreateIngestOptions = {}): IngestFacade {
  const source = opts.env ?? process.env;
  const parsed = ingestEnvSchema.safeParse(source);
  if (!parsed.success) {
    const keys = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`ingest env invalid or missing: ${keys}`);
  }

  const ownsSql = opts.sql === undefined;
  const sql = opts.sql ?? createDb(parsed.data.INGEST_DATABASE_URL);
  const keyProvider =
    opts.keyProvider ??
    localKeyProviderFromEnv({
      currentKeyBase64: parsed.data.AUTH_FIELD_ENCRYPTION_KEY,
      currentKeyIdRaw: parsed.data.AUTH_FIELD_ENCRYPTION_KEY_ID,
      previousKeysRaw: parsed.data.AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS,
    });

  return {
    async receiveWebhook(input) {
      const reads = createSensitiveReadCollector();
      const sensitive = createSensitiveCrypto(keyProvider, { reads });
      return receiveWebhook(sql, sensitive, {
        ...input,
        toleranceSec: input.toleranceSec ?? 300,
        requiresTimestamp: input.requiresTimestamp ?? true,
      });
    },
    async close() {
      if (ownsSql) await sql.end({ timeout: 5 });
    },
  };
}
