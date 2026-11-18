import type { Sql } from "../client.ts";
import { createEnvelopeCrypto } from "./envelope-crypto.ts";
import { parseEnvelope } from "./envelope.ts";
import {
  fetchEnvelopeRows,
  qualifyTarget,
  type QualifiedTarget,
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
  const qual = qualifyTarget(input.target);
  const rows = await fetchEnvelopeRows(
    input.sql,
    qual,
    input.afterId,
    input.limit,
  );
  return rewriteEnvelopeRows(input, qual, rows);
}

async function rewriteEnvelopeRows(
  input: {
    sql: Sql;
    crypto: ReturnType<typeof createEnvelopeCrypto>;
    currentKeyId: string;
    limit: number;
  },
  q: QualifiedTarget,
  rows: { id: string; ciphertext: string }[],
): Promise<ReencryptSliceResult> {
  let reencrypted = 0;
  let lastId: string | null = null;
  const sourceKeyIds: string[] = [];
  for (const row of rows) {
    lastId = row.id;
    const n = await maybeRewriteOne(input, q, row);
    if (n) {
      sourceKeyIds.push(n);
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

async function maybeRewriteOne(
  input: {
    sql: Sql;
    crypto: ReturnType<typeof createEnvelopeCrypto>;
    currentKeyId: string;
  },
  q: QualifiedTarget,
  row: { id: string; ciphertext: string },
): Promise<string | null> {
  const parsed = parseEnvelope(row.ciphertext);
  if (parsed.keyId === input.currentKeyId) return null;
  const ref = {
    schema: q.schema,
    table: q.table,
    column: q.column,
    rowId: row.id,
  };
  const plain = await input.crypto.decrypt(row.ciphertext, ref);
  const next = await input.crypto.encrypt(plain, ref);
  await input.sql.unsafe(
    `UPDATE "${q.schema}"."${q.table}" SET "${q.column}" = $1
     WHERE "${q.idColumn}" = $2 AND "${q.column}" = $3`,
    [next, row.id, row.ciphertext],
  );
  return parsed.keyId;
}
