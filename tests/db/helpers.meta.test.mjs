import assert from "node:assert/strict";
import { test } from "node:test";
import { text, uuid } from "drizzle-orm/pg-core";
import { classify } from "../../template/packages/db/src/classification.ts";
import {
  nullable,
  orgId,
  pkUuidV7,
  timestamps,
} from "../../template/packages/db/src/columns.ts";
import {
  getClassification,
  getNullableReason,
  isPkUuidV7,
} from "../../template/packages/db/src/meta.ts";
import {
  forceRlsSql,
  tenantIsolationPolicy,
} from "../../template/packages/db/src/rls.ts";

test("classification helpers register metadata for the linter", () => {
  const col = classify.sensible(text("nir"));
  assert.equal(getClassification(col), "sensible");
  assert.equal(getClassification(classify.personnel(text("email"))), "personnel");
  assert.equal(getClassification(classify.public(text("slug"))), "public");
});

test("nullable(reason) registers justification", () => {
  const col = nullable("optional until verified")(classify.interne(text("nick")));
  assert.equal(getNullableReason(col), "optional until verified");
  assert.equal(getClassification(col), "interne");
  assert.throws(() => nullable("  ")(text("x")), /non-empty/);
});

test("pkUuidV7, orgId, timestamps are classified interne", () => {
  const id = pkUuidV7();
  const org = orgId();
  const { createdAt, updatedAt } = timestamps();
  assert.equal(getClassification(id), "interne");
  assert.equal(getClassification(org), "interne");
  assert.equal(getClassification(createdAt), "interne");
  assert.equal(getClassification(updatedAt), "interne");
  assert.equal(isPkUuidV7(id), true);
  assert.equal(isPkUuidV7(org), false);
  // smoke: builders are drizzle columns
  assert.equal(typeof id, "object");
  assert.equal(typeof uuid("x"), "object");
});

test("tenantIsolationPolicy and forceRlsSql helpers", () => {
  const policy = tenantIsolationPolicy();
  assert.equal(policy.name, "tenant_isolation");
  assert.equal(forceRlsSql("app.tenant_docs"), 
    'ALTER TABLE "app"."tenant_docs" FORCE ROW LEVEL SECURITY;');
  assert.throws(() => forceRlsSql("tenant_docs"), /schema\.table/);
});
