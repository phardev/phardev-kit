import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  AUDIT_META_KEYS,
  AuditExtraMetaConfigError,
  configureAuditExtraMeta,
  parseAuditMeta,
  resetAuditExtraMetaForTests,
} from "../../template/packages/db/src/audit/meta.ts";

afterEach(() => {
  resetAuditExtraMetaForTests();
});

test("audit meta allowlist rejects unknown keys and free-form PII fields", () => {
  assert.deepEqual(parseAuditMeta({ errorCode: "Error" }), {
    errorCode: "Error",
  });
  assert.throws(() => parseAuditMeta({ email: "a@b.c" }), /unrecognized|invalid/i);
  assert.throws(
    () => parseAuditMeta({ input: { nir: "x" } }),
    /unrecognized|invalid/i,
  );
});

test("audit meta accepts bounded targetOrgIds uuid list (#92 / 018)", () => {
  assert.ok(AUDIT_META_KEYS.includes("targetOrgIds"));
  const orgA = "11111111-1111-4111-8111-111111111111";
  const orgB = "22222222-2222-4222-8222-222222222222";
  assert.deepEqual(parseAuditMeta({ targetOrgIds: [orgA, orgB] }), {
    targetOrgIds: [orgA, orgB],
  });
  assert.throws(
    () => parseAuditMeta({ targetOrgIds: ["not-a-uuid"] }),
    /uuid|invalid/i,
  );
  assert.throws(
    () =>
      parseAuditMeta({
        targetOrgIds: Array.from({ length: 65 }, (_, i) => {
          const n = String(i).padStart(12, "0");
          return `00000000-0000-4000-8000-${n}`;
        }),
      }),
    /too big|array|max|invalid/i,
  );
});

test("audit meta rejects duplicate targetOrgIds (#92)", () => {
  const id = "11111111-1111-4111-8111-111111111111";
  assert.throws(
    () => parseAuditMeta({ targetOrgIds: [id, id] }),
    /duplicate|unique|invalid/i,
  );
});

test("project extraMetaKeys merge into allowlist (#107 / 026)", () => {
  configureAuditExtraMeta({
    previousFlag: { type: "string", max: 32 },
    objectId: { type: "uuid" },
    documentVersion: { type: "int", min: 0, max: 1000 },
  });
  const org = "11111111-1111-4111-8111-111111111111";
  const objectId = "33333333-3333-4333-8333-333333333333";
  assert.deepEqual(
    parseAuditMeta({
      previousFlag: "draft",
      objectId,
      documentVersion: 2,
      targetOrgIds: [org],
    }),
    {
      previousFlag: "draft",
      objectId,
      documentVersion: 2,
      targetOrgIds: [org],
    },
  );
  assert.throws(
    () => parseAuditMeta({ previousFlag: "draft", email: "a@b.c" }),
    /unrecognized|invalid/i,
  );
  assert.throws(
    () => parseAuditMeta({ documentVersion: -1 }),
    /too small|invalid|min/i,
  );
});

test("extraMetaKeys reject kit key collision and bad key names (#107)", () => {
  assert.throws(
    () => configureAuditExtraMeta({ errorCode: { type: "string" } }),
    (err) =>
      err instanceof AuditExtraMetaConfigError &&
      /collides|AUDIT_META_KEYS/i.test(err.message),
  );
  assert.throws(
    () => configureAuditExtraMeta({ "Bad-Key": { type: "uuid" } }),
    AuditExtraMetaConfigError,
  );
});

test("extraMetaKeys empty resets to kit-only allowlist (#107)", () => {
  configureAuditExtraMeta({ objectId: { type: "uuid" } });
  configureAuditExtraMeta({});
  assert.throws(
    () =>
      parseAuditMeta({
        objectId: "33333333-3333-4333-8333-333333333333",
      }),
    /unrecognized|invalid/i,
  );
});
