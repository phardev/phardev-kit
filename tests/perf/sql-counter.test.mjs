import assert from "node:assert/strict";
import { test } from "node:test";
import { createSqlCounter } from "../../template/.kit/scripts/perf/sql-counter.mjs";

test("sql counter bumps on tagged calls and enforces ceiling", () => {
  const fake = Object.assign(
    (strings, ...values) => ({ strings, values }),
    {
      unsafe: async () => [],
    },
  );
  const { sql, reset, getCount, assertUnder } = createSqlCounter(fake, {
    maxQueries: 2,
  });
  reset();
  sql`select 1`;
  assert.equal(getCount(), 1);
  sql.unsafe("select 2");
  assert.equal(getCount(), 2);
  assert.doesNotThrow(() => assertUnder(2));
  sql`select 3`;
  assert.throws(() => assertUnder(2), /N\+1 budget exceeded/);
});
