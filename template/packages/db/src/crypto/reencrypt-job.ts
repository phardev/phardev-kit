import type { AuditWriter } from "../audit/write-audit.ts";
import type { Sql } from "../client.ts";
import { createEnvelopeCrypto } from "./envelope-crypto.ts";
import type { KeyProvider } from "./key-provider.ts";
import { drainReencryptBatch } from "./reencrypt-drain.ts";
import type { ReencryptTarget } from "./reencrypt-targets.ts";

export type RunReencryptBatchOptions = {
  sql: Sql;
  provider: KeyProvider;
  audit: AuditWriter;
  targets: readonly ReencryptTarget[];
  batchSize?: number;
};

export type ReencryptBatchResult = {
  reencrypted: number;
  done: boolean;
  /** Distinct source keyIds touched in this batch. */
  sourceKeyIds: string[];
  /** Rows rewritten per source keyId. */
  sourceKeyCounts: Record<string, number>;
};

/**
 * Idempotent batch: select rows whose envelope keyId ≠ current, rewrite.
 * Resume is state-based (no in-memory cursor) — safe across process restarts.
 */
export async function runReencryptBatch(
  opts: RunReencryptBatchOptions,
): Promise<ReencryptBatchResult> {
  const currentKeyId = opts.provider.currentKeyId();
  const progress = await drainReencryptBatch({
    sql: opts.sql,
    crypto: createEnvelopeCrypto(opts.provider),
    currentKeyId,
    targets: opts.targets,
    batchSize: opts.batchSize ?? 50,
  });
  const sourceKeyIds = Object.keys(progress.sourceKeyCounts).sort();
  await writeBatchAudit(
    opts.audit,
    currentKeyId,
    progress.reencrypted,
    progress.sourceKeyCounts,
  );
  return {
    reencrypted: progress.reencrypted,
    done: progress.done,
    sourceKeyIds,
    sourceKeyCounts: progress.sourceKeyCounts,
  };
}

async function writeBatchAudit(
  audit: AuditWriter,
  targetKeyId: string,
  sensitiveRowCount: number,
  sourceKeyCounts: Record<string, number>,
): Promise<void> {
  await audit.write({
    action: "crypto.reencrypt_batch",
    result: "allowed",
    meta: {
      sensitiveRowCount,
      keyId: targetKeyId,
      ...(Object.keys(sourceKeyCounts).length > 0
        ? { sourceKeyCounts }
        : {}),
    },
  });
}
