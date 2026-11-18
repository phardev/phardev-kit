declare const sql: { unsafe: (q: string) => unknown; raw: (q: string) => unknown };

export const badUnsafe = sql.unsafe("select 1");
export const badRaw = sql.raw("select 1");
