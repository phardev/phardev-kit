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
  lastId: string | null;
  exhausted: boolean;
  sourceKeyIds: string[];
};

export async function reencryptTargetSlice(input: {
  sql: Sql;
  crypto: ReturnType<typeof createEnvelopeCrypto>;
  currentKeyId: string;
  target: ReencryptTarget;
  afterId: string | null;
  limit: number;
}): Promise<ReencryptSliceResult> {
  const rows = await fetchEnvelopeRows(
    input.sql,
    input.target,
    input.afterId,
    input.limit,
  );
  let reencrypted = 0;
  let lastId: string | null = null;
  const sourceKeyIds: string[] = [];
  for (const row of rows) {
    lastId = row.id;
    const source = await maybeRewrite(input, row);
    if (source) {
      sourceKeyIds.push(source);
      reencrypted += 1;
    }
  }
  return {
    reencrypted,
    lastId,
    exhausted: rows.length < input.limit,
    sourceKeyIds,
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
