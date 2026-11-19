import type { Sql } from "../client.ts";
import { createEnvelopeCrypto } from "./envelope-crypto.ts";
import { reencryptTargetSlice } from "./reencrypt-slice.ts";
import type { ReencryptTarget } from "./reencrypt-targets.ts";

export async function drainReencryptBatch(input: {
  sql: Sql;
  crypto: ReturnType<typeof createEnvelopeCrypto>;
  currentKeyId: string;
  targets: readonly ReencryptTarget[];
  batchSize: number;
}): Promise<{
  reencrypted: number;
  done: boolean;
  sourceKeyCounts: Record<string, number>;
}> {
  const sourceKeyCounts: Record<string, number> = {};
  let reencrypted = 0;

  for (const target of input.targets) {
    while (reencrypted < input.batchSize) {
      const step = await reencryptTargetSlice({
        sql: input.sql,
        crypto: input.crypto,
        currentKeyId: input.currentKeyId,
        target,
        limit: input.batchSize - reencrypted,
      });
      for (const [id, n] of Object.entries(step.sourceKeyCounts)) {
        sourceKeyCounts[id] = (sourceKeyCounts[id] ?? 0) + n;
      }
      reencrypted += step.reencrypted;
      if (step.exhausted) break;
      if (reencrypted >= input.batchSize) break;
    }
    if (reencrypted >= input.batchSize) break;
  }

  // Under-filled batch ⇒ every target exhausted for non-current keyIds.
  return {
    reencrypted,
    done: reencrypted < input.batchSize,
    sourceKeyCounts,
  };
}
