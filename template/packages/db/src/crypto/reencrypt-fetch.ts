import type { Sql } from "../client.ts";
import { ENVELOPE_PREFIX } from "./envelope.ts";
import { assertSqlIdent, type ReencryptTarget } from "./reencrypt-targets.ts";

const NIL_UUID = "00000000-0000-0000-0000-000000000000";

export type QualifiedTarget = {
  schema: string;
  table: string;
  column: string;
  idColumn: string;
};

export function qualifyTarget(target: ReencryptTarget): QualifiedTarget {
  return {
    schema: assertSqlIdent(target.schema),
    table: assertSqlIdent(target.table),
    column: assertSqlIdent(target.column),
    idColumn: assertSqlIdent(target.idColumn),
  };
}

export async function fetchEnvelopeRows(
  sql: Sql,
  q: QualifiedTarget,
  afterId: string | null,
  limit: number,
): Promise<{ id: string; ciphertext: string }[]> {
  return (await sql.unsafe(
    `SELECT "${q.idColumn}" AS id, "${q.column}" AS ciphertext
     FROM "${q.schema}"."${q.table}"
     WHERE "${q.idColumn}" > $1 AND "${q.column}" LIKE $2
     ORDER BY "${q.idColumn}" LIMIT $3`,
    [afterId ?? NIL_UUID, `${ENVELOPE_PREFIX}%`, limit],
  )) as { id: string; ciphertext: string }[];
}
