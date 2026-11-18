import assert from "node:assert/strict";
import { test } from "node:test";
import {
  TimeoutError,
  withTimeout,
} from "../../template/packages/integrations/src/timeout.ts";

test("withTimeout rejects when work exceeds budget", async () => {
  await assert.rejects(
    () =>
      withTimeout(
        async (signal) => {
          await new Promise((r) => {
            const t = setTimeout(r, 200);
            signal.addEventListener("abort", () => clearTimeout(t), {
              once: true,
            });
          });
          return "done";
        },
        { ms: 30 },
      ),
    (err) => err instanceof TimeoutError,
  );
});

test("withTimeout resolves when work finishes in time", async () => {
  const out = await withTimeout(async () => "ok", { ms: 200 });
  assert.equal(out, "ok");
});
