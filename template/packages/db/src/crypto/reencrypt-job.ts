import type { AuditWriter } from "../audit/write-audit.ts";
import type { Sql } from "../client.ts";
import { createEnvelopeCrypto } from "./envelope-crypto.ts";
import type { KeyProvider } from "./key-provider.ts";
import { drainReencryptBatch } from "./reencrypt-drain.ts";
import {
  memoryReencryptStore,
  type ReencryptCheckpoint,
  type ReencryptStateStore,
} from "./reencrypt-store.ts";
import type { ReencryptTarget } from "./reencrypt-targets.ts";

export {
  memoryReencryptStore,
  type ReencryptCheckpoint,
  type ReencryptStateStore,
} from "./reencrypt-store.ts";

export type RunReencryptBatchOptions = {
  sql: Sql;
  provider: KeyProvider;
  audit: AuditWriter;
  targets: readonly ReencryptTarget[];
  store: ReencryptStateStore;
  batchSize?: number;
};

export type ReencryptBatchResult = {
  reencrypted: number;
  done: boolean;
  checkpoint: ReencryptCheckpoint;
  sourceKeyIds: string[];
};

/** Idempotent batch: re-encrypt envelopes whose keyId ≠ current. */
export async function runReencryptBatch(
  opts: RunReencryptBatchOptions,
): Promise<ReencryptBatchResult> {
  const currentKeyId = opts.provider.currentKeyId();
  const progress = await drainReencryptBatch({
    sql: opts.sql,
    crypto: createEnvelopeCrypto(opts.provider),
    currentKeyId,
    targets: opts.targets,
    checkpoint: await opts.store.load(),
    batchSize: opts.batchSize ?? 50,
  });
  await opts.store.save(progress.checkpoint);
  const sourceKeyIds = [...new Set(progress.sourceKeyIds)];
  await writeBatchAudit(opts.audit, currentKeyId, progress.reencrypted, sourceKeyIds);
  return {
    reencrypted: progress.reencrypted,
    done: progress.checkpoint.targetIndex >= opts.targets.length,
    checkpoint: progress.checkpoint,
    sourceKeyIds,
  };
}

async function writeBatchAudit(
  audit: AuditWriter,
  keyId: string,
  sensitiveRowCount: number,
  sourceKeyIds: string[],
): Promise<void> {
  await audit.write({
    action: "crypto.reencrypt_batch",
    result: "allowed",
    meta: {
      sensitiveRowCount,
      keyId,
      ...(sourceKeyIds[0] ? { sourceKeyId: sourceKeyIds[0] } : {}),
    },
  });
}
