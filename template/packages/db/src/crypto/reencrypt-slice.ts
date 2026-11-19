import type { Sql } from "../client.ts";
import { createEnvelopeCrypto } from "./envelope-crypto.ts";
import { parseEnvelope } from "./envelope.ts";
import {
  fetchEnvelopeRows,
  updateEnvelopeRow,
} from "./reencrypt-fetch.ts";
import type { ReencryptTarget } from "./reencrypt-targets.ts";

export type ReencryptSliceResult = {
  reencrypted: number;
  exhausted: boolean;
  /** source keyId → rows rewritten in this slice */
  sourceKeyCounts: Record<string, number>;
};

export async function reencryptTargetSlice(input: {
  sql: Sql;
  crypto: ReturnType<typeof createEnvelopeCrypto>;
  currentKeyId: string;
  target: ReencryptTarget;
  limit: number;
}): Promise<ReencryptSliceResult> {
  const rows = await fetchEnvelopeRows(
    input.sql,
    input.target,
    input.currentKeyId,
    input.limit,
  );
  const sourceKeyCounts: Record<string, number> = {};
  let reencrypted = 0;
  for (const row of rows) {
    const source = await maybeRewrite(input, row);
    if (source) {
      sourceKeyCounts[source] = (sourceKeyCounts[source] ?? 0) + 1;
      reencrypted += 1;
    }
  }
  return {
    reencrypted,
    exhausted: rows.length < input.limit,
    sourceKeyCounts,
  };
}

async function maybeRewrite(
  input: {
    sql: Sql;
    crypto: ReturnType<typeof createEnvelopeCrypto>;
    currentKeyId: string;
    target: ReencryptTarget;
  },
  row: { id: string; ciphertext: string },
): Promise<string | null> {
  const parsed = parseEnvelope(row.ciphertext);
  if (parsed.keyId === input.currentKeyId) return null;
  const ref = {
    schema: input.target.schema,
    table: input.target.table,
    column: input.target.column,
    rowId: row.id,
  };
  const plain = await input.crypto.decrypt(row.ciphertext, ref);
  const next = await input.crypto.encrypt(plain, ref);
  await updateEnvelopeRow(input.sql, input.target, {
    id: row.id,
    ciphertext: row.ciphertext,
    next,
  });
  return parsed.keyId;
}
