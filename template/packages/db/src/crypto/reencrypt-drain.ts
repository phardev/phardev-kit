import type { Sql } from "../client.ts";
import { createEnvelopeCrypto } from "./envelope-crypto.ts";
import { reencryptTargetSlice } from "./reencrypt-slice.ts";
import type { ReencryptCheckpoint } from "./reencrypt-store.ts";
import type { ReencryptTarget } from "./reencrypt-targets.ts";

export async function drainReencryptBatch(input: {
  sql: Sql;
  crypto: ReturnType<typeof createEnvelopeCrypto>;
  currentKeyId: string;
  targets: readonly ReencryptTarget[];
  checkpoint: ReencryptCheckpoint;
  batchSize: number;
}): Promise<{
  checkpoint: ReencryptCheckpoint;
  reencrypted: number;
  sourceKeyIds: string[];
}> {
  let checkpoint = input.checkpoint;
  let reencrypted = 0;
  const sourceKeyIds: string[] = [];
  while (canContinue(checkpoint, input.targets.length, reencrypted, input.batchSize)) {
    const step = await stepOneTarget(input, checkpoint, reencrypted);
    reencrypted += step.reencrypted;
    sourceKeyIds.push(...step.sourceKeyIds);
    checkpoint = step.checkpoint;
  }
  return { checkpoint, reencrypted, sourceKeyIds };
}

function canContinue(
  checkpoint: ReencryptCheckpoint,
  targetCount: number,
  reencrypted: number,
  batchSize: number,
): boolean {
  return checkpoint.targetIndex < targetCount && reencrypted < batchSize;
}

async function stepOneTarget(
  input: {
    sql: Sql;
    crypto: ReturnType<typeof createEnvelopeCrypto>;
    currentKeyId: string;
    targets: readonly ReencryptTarget[];
    batchSize: number;
  },
  checkpoint: ReencryptCheckpoint,
  reencrypted: number,
): Promise<{
  checkpoint: ReencryptCheckpoint;
  reencrypted: number;
  sourceKeyIds: string[];
}> {
  const target = input.targets[checkpoint.targetIndex];
  if (!target) {
    return {
      checkpoint: { targetIndex: checkpoint.targetIndex + 1, afterId: null },
      reencrypted: 0,
      sourceKeyIds: [],
    };
  }
  const step = await reencryptTargetSlice({
    sql: input.sql,
    crypto: input.crypto,
    currentKeyId: input.currentKeyId,
    target,
    afterId: checkpoint.afterId,
    limit: input.batchSize - reencrypted,
  });
  return {
    reencrypted: step.reencrypted,
    sourceKeyIds: step.sourceKeyIds,
    checkpoint: step.exhausted
      ? { targetIndex: checkpoint.targetIndex + 1, afterId: null }
      : { targetIndex: checkpoint.targetIndex, afterId: step.lastId },
  };
}
