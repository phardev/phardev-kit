import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  assertJournalWhenStrictlyIncreasing,
  ensureJournalWhenStrictlyIncreasing,
  listMigrationSqlFiles,
  syncJournalFromSqlFiles,
} from "../../template/.kit/scripts/db-test/journal.mjs";
import { migrationSqlPaths } from "../../template/.kit/scripts/db-test/env.mjs";

test("migrationSqlPaths lists all kit SQL sorted (no fixed list)", () => {
  const paths = migrationSqlPaths();
  assert.ok(paths.length >= 12);
  const names = paths.map((p) => p.split(/[/\\]/).pop());
  assert.equal(names[0], "0000_bootstrap.sql");
  assert.equal(names[8], "0008_worker_audit_insert.sql");
  assert.equal(names[9], "0009_kit_roles_idempotent.sql");
  assert.equal(names[10], "0010_kit_login_lockout_fingerprint.sql");
  assert.equal(names[11], "0011_kit_transaction_timeout.sql");
  assert.deepEqual(names, [...names].toSorted());
});

test("syncJournalFromSqlFiles adds kit tags without dropping project 0009", () => {
  const dir = mkdtempSync(join(tmpdir(), "kit-007-journal-"));
  try {
    mkdirSync(join(dir, "meta"), { recursive: true });
    writeFileSync(join(dir, "0000_bootstrap.sql"), "-- kit\n", "utf8");
    writeFileSync(join(dir, "0009_org_profiles.sql"), "-- projet\n", "utf8");
    writeFileSync(
      join(dir, "meta/_journal.json"),
      JSON.stringify({
        version: "7",
        dialect: "postgresql",
        entries: [
          {
            idx: 0,
            version: "7",
            when: 1795163148727,
            tag: "0009_org_profiles",
            breakpoints: true,
          },
        ],
      }),
      "utf8",
    );

    const journal = syncJournalFromSqlFiles(dir);
    const tags = journal.entries.map((e) => e.tag);
    assert.deepEqual(tags, ["0000_bootstrap", "0009_org_profiles"]);
    assert.equal(
      journal.entries.find((e) => e.tag === "0009_org_profiles")?.when,
      1795163148727,
    );
    assert.equal(listMigrationSqlFiles(dir).length, 2);
    assertJournalWhenStrictlyIncreasing(journal.entries);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("assertJournalWhenStrictlyIncreasing rejects non-monotone when (#037)", () => {
  assert.throws(
    () =>
      assertJournalWhenStrictlyIncreasing([
        { idx: 0, when: 100, tag: "a" },
        { idx: 1, when: 100, tag: "b" },
      ]),
    /strictly increasing/,
  );
});

test("ensureJournalWhenStrictlyIncreasing bumps forward (#037)", () => {
  const out = ensureJournalWhenStrictlyIncreasing([
    { idx: 0, when: 1795163148727, tag: "0009_p" },
    { idx: 1, when: 1700000000005, tag: "0012_kit" },
  ]);
  assert.equal(out[0].when, 1795163148727);
  assert.equal(out[1].when, 1795163148728);
  assertJournalWhenStrictlyIncreasing(out);
});

test("syncJournalFromSqlFiles heals kit when after high project when (#037)", () => {
  const dir = mkdtempSync(join(tmpdir(), "kit-037-journal-"));
  try {
    mkdirSync(join(dir, "meta"), { recursive: true });
    writeFileSync(join(dir, "0009_org_profiles.sql"), "-- projet\n", "utf8");
    writeFileSync(join(dir, "0012_kit_extra.sql"), "-- kit\n", "utf8");
    writeFileSync(
      join(dir, "meta/_journal.json"),
      JSON.stringify({
        version: "7",
        dialect: "postgresql",
        entries: [
          {
            idx: 0,
            version: "7",
            when: 1795163148727,
            tag: "0009_org_profiles",
            breakpoints: true,
          },
          {
            idx: 1,
            version: "7",
            when: 1700000000012,
            tag: "0012_kit_extra",
            breakpoints: true,
          },
        ],
      }),
      "utf8",
    );
    const journal = syncJournalFromSqlFiles(dir);
    assertJournalWhenStrictlyIncreasing(journal.entries);
    assert.ok(
      journal.entries[1].when > journal.entries[0].when,
      "kit when must be bumped above project when",
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
