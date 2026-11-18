import assert from "node:assert/strict";
import { test } from "node:test";
import { lintSchema } from "../../template/packages/db/src/lint-schema.ts";
import { analyticsWorkerRun } from "../../template/packages/db/src/schemas/analytics-worker-run.ts";
import { externalRef } from "../../template/packages/db/src/schemas/external-ref.ts";
import { inboundEvent } from "../../template/packages/db/src/schemas/inbound-event.ts";
import { outbox } from "../../template/packages/db/src/schemas/outbox.ts";
import { syncCursor } from "../../template/packages/db/src/schemas/sync-cursor.ts";

test("integration tables pass schema linter", () => {
  const result = lintSchema([
    outbox,
    inboundEvent,
    externalRef,
    syncCursor,
    analyticsWorkerRun,
  ]);
  assert.equal(result.ok, true, JSON.stringify(result.issues, null, 2));
});
