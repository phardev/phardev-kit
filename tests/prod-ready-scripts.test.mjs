import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { templateRoot } from "./helpers/kit-lock-fixture.mjs";

const dir = join(templateRoot, ".kit", "scripts", "prod-ready");

const EXPECTED = [
  "check-iam-mfa.sh",
  "check-no-long-lived-keys.sh",
  "check-iam-least-privilege.sh",
  "check-password-policy.sh",
  "check-sg-ssh.sh",
  "check-rds-private.sh",
  "check-rds-backup.sh",
  "check-imdsv2.sh",
  "check-ebs-encryption.sh",
  "check-vpc.sh",
  "check-s3.sh",
  "check-monitoring.sh",
];

test("tous les scripts prod-ready listés existent", () => {
  const present = new Set(readdirSync(dir));
  for (const f of EXPECTED) {
    assert.ok(present.has(f), `manquant: ${f}`);
  }
});

test("garde-fou PROD_READY_ALLOW_WRITE présent", () => {
  for (const f of EXPECTED) {
    const body = readFileSync(join(dir, f), "utf8");
    assert.match(
      body,
      /PROD_READY_ALLOW_WRITE/,
      `${f}: doit refuser PROD_READY_ALLOW_WRITE`,
    );
  }
});
