import assert from "node:assert/strict";
import { test } from "node:test";
import { lintSchema } from "../../template/packages/db/src/lint-schema.ts";
import * as fx from "../fixtures/db/schema-lint-examples.ts";

function rulesOf(tables) {
  return lintSchema(tables).issues.map((i) => i.rule);
}

test("empty schema is compliant", () => {
  const result = lintSchema([]);
  assert.equal(result.ok, true);
  assert.deepEqual(result.issues, []);
});

test("rule defineTable-required: fail and ok", () => {
  const fail = lintSchema([fx.rawPgTable]);
  assert.ok(fail.issues.some((i) => i.rule === "defineTable-required"));
  assert.ok(
    fail.issues.some((i) =>
      /utilise defineTable : sans métadonnées/i.test(i.message),
    ),
  );
  assert.equal(
    lintSchema([fx.refOk]).issues.some((i) => i.rule === "defineTable-required"),
    false,
  );
});

test("rule fk-required: fail and ok", () => {
  assert.ok(rulesOf([fx.missingFkOtherId]).includes("fk-required"));
  assert.equal(lintSchema([fx.orgsOk, fx.docsOk]).ok, true);
});

test("fk-required: org_id has no exception (FK to auth.organization)", () => {
  assert.ok(
    lintSchema([fx.missingFk]).issues.some(
      (i) => i.rule === "fk-required" && i.column === "org_id",
    ),
  );
  const helper = lintSchema([fx.orgIdHelperOk]);
  assert.equal(
    helper.issues.some((i) => i.rule === "fk-required"),
    false,
    JSON.stringify(helper.issues),
  );
});

test("rule fk-on-delete: fail and ok", () => {
  assert.ok(rulesOf([fx.fkNoOnDelete]).includes("fk-on-delete"));
  assert.equal(
    lintSchema([fx.orgsOk, fx.docsOk]).issues.some((i) => i.rule === "fk-on-delete"),
    false,
  );
});

test("rule pk-uuid-v7: fail and ok", () => {
  assert.ok(rulesOf([fx.pkNotUuidV7]).includes("pk-uuid-v7"));
  assert.ok(rulesOf([fx.missingClass]).includes("pk-uuid-v7"));
  assert.equal(
    lintSchema([fx.orgsOk, fx.docsOk, fx.refOk]).issues.some(
      (i) => i.rule === "pk-uuid-v7",
    ),
    false,
  );
});

test("rule classification: fail and ok", () => {
  assert.ok(rulesOf([fx.missingClass]).includes("classification"));
  assert.equal(
    lintSchema([fx.refOk]).issues.some((i) => i.rule === "classification"),
    false,
  );
});

test("rule nullable-justified: fail and ok", () => {
  assert.ok(rulesOf([fx.nullableUnjustified]).includes("nullable-justified"));
  assert.equal(
    lintSchema([fx.docsOk, fx.orgsOk]).issues.some(
      (i) => i.rule === "nullable-justified",
    ),
    false,
  );
});

test("rule forbidden-type smallint: fail and ok", () => {
  assert.ok(rulesOf([fx.smallintQty]).includes("forbidden-type"));
  assert.equal(
    lintSchema([fx.refOk]).issues.some((i) => i.rule === "forbidden-type"),
    false,
  );
});

test("rule forbidden-type timestamp without tz: fail and ok", () => {
  const issues = lintSchema([fx.timestampNoTz]).issues.filter(
    (i) => i.rule === "forbidden-type",
  );
  assert.ok(issues.some((i) => /timestamptz/i.test(i.message)));
  assert.equal(
    lintSchema([fx.orgsOk]).issues.some((i) => i.rule === "forbidden-type"),
    false,
  );
});

test("rule forbidden-table-name: fail and ok", () => {
  assert.ok(rulesOf([fx.forbiddenTestTable]).includes("forbidden-table-name"));
  assert.ok(rulesOf([fx.forbiddenBackupTable]).includes("forbidden-table-name"));
  assert.equal(
    lintSchema([fx.refOk]).issues.some((i) => i.rule === "forbidden-table-name"),
    false,
  );
});

test("rule tenant-timestamps: fail and ok", () => {
  assert.ok(rulesOf([fx.tenantMissingTimestamps]).includes("tenant-timestamps"));
  assert.equal(
    lintSchema([fx.orgsOk, fx.docsOk]).issues.some(
      (i) => i.rule === "tenant-timestamps",
    ),
    false,
  );
});

test("rule tenant-rls (enable + force + policy): fail and ok", () => {
  const noRls = rulesOf([fx.tenantNoRls]);
  assert.ok(noRls.includes("tenant-rls"));

  const noForce = lintSchema([fx.tenantRlsNoForce]).issues.filter(
    (i) => i.rule === "tenant-rls",
  );
  assert.ok(noForce.some((i) => /FORCE/i.test(i.message)));

  const ok = lintSchema([fx.orgsOk, fx.docsOk]);
  assert.equal(
    ok.issues.some((i) => i.rule === "tenant-rls"),
    false,
    JSON.stringify(ok.issues),
  );
});

test("#24: FK to auth.organization under organization_id triggers tenant rules", () => {
  const bad = lintSchema([fx.tenantByOrganizationIdNoRls]);
  assert.ok(
    bad.issues.some((i) => i.rule === "tenant-rls"),
    JSON.stringify(bad.issues),
  );

  const ok = lintSchema([fx.tenantByOrganizationIdOk]);
  assert.equal(
    ok.issues.some(
      (i) => i.rule === "tenant-rls" || i.rule === "tenant-timestamps",
    ),
    false,
    JSON.stringify(ok.issues),
  );
});

test("#24: table without org FK keeps non-tenant behaviour", () => {
  const result = lintSchema([fx.refOk]);
  assert.equal(
    result.issues.some(
      (i) => i.rule === "tenant-rls" || i.rule === "tenant-timestamps",
    ),
    false,
    JSON.stringify(result.issues),
  );
});

test("rule money-type: fail on float amount, ok with money()", () => {
  assert.ok(rulesOf([fx.moneyFloatBad]).includes("money-type"));
  assert.equal(
    lintSchema([fx.moneyOk]).issues.some((i) => i.rule === "money-type"),
    false,
  );
});

test("rule float-justified: fail and ok", () => {
  assert.ok(rulesOf([fx.moneyFloatBad]).includes("float-justified"));
  assert.equal(
    lintSchema([fx.floatJustifiedOk]).issues.some(
      (i) => i.rule === "float-justified",
    ),
    false,
  );
});

test("rule hashed-token: fail without expiry, ok with expires_at", () => {
  assert.ok(rulesOf([fx.tokenNoExpiry]).includes("hashed-token"));
  assert.equal(
    lintSchema([fx.tokenOk]).issues.some((i) => i.rule === "hashed-token"),
    false,
  );
});

test("rule index-justified: fail and ok", () => {
  assert.ok(rulesOf([fx.indexUnjustified]).includes("index-justified"));
  assert.equal(
    lintSchema([fx.indexOk]).issues.some((i) => i.rule === "index-justified"),
    false,
    JSON.stringify(lintSchema([fx.indexOk]).issues),
  );
});
