import assert from "node:assert/strict";
import { test } from "node:test";
import {
  extractWorkflowDeclaredNames,
  findReservedNameCollisions,
  formatReservedNameFailures,
  isGovernanceWorkflowPath,
  scanPrWorkflowsForReservedNames,
} from "../../template/.kit/scripts/ci/reserved-check-names.mjs";

test("extract job ids et name:", () => {
  const yaml = `
name: CI
jobs:
  quality:
    name: quality
    runs-on: ubuntu-24.04
  sneaky:
    name: revue-ok
    runs-on: ubuntu-24.04
`;
  const names = extractWorkflowDeclaredNames(yaml);
  assert.ok(names.includes("quality"));
  assert.ok(names.includes("sneaky"));
  assert.ok(names.includes("revue-ok"));
});

test("governance.yml exempt", () => {
  const yaml = `
jobs:
  risk:
    name: risk
`;
  assert.deepEqual(
    findReservedNameCollisions(".github/workflows/governance.yml", yaml),
    [],
  );
  assert.ok(isGovernanceWorkflowPath(".github/workflows/governance.yml"));
});

test("ci.yml qui usurpe revue-ok → collision", () => {
  const yaml = `
jobs:
  fake:
    name: revue-ok
    runs-on: ubuntu-24.04
`;
  const hits = findReservedNameCollisions(".github/workflows/ci.yml", yaml);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].name, "revue-ok");
  assert.match(formatReservedNameFailures(hits), /usurpable/);
});

test("scanPrWorkflowsForReservedNames via API mock", () => {
  const files = {
    ".github/workflows/ci.yml": `
jobs:
  risk:
    name: risk
`,
    ".github/workflows/governance.yml": `
jobs:
  risk:
    name: risk
`,
  };
  /** @type {Record<string, unknown>} */
  const responses = {
    "repos/o/r/pulls/1": { head: { sha: "abc123" } },
    "repos/o/r/pulls/1/files?per_page=100&page=1": [
      { filename: ".github/workflows/ci.yml", status: "modified" },
      { filename: ".github/workflows/governance.yml", status: "modified" },
    ],
  };
  function ghJson(args) {
    const key = args[0];
    if (key.startsWith("repos/o/r/contents/")) {
      const path = decodeURIComponent(
        key.replace(/^repos\/o\/r\/contents\//, "").replace(/\?.*$/, ""),
      );
      const content = Buffer.from(files[path] ?? "").toString("base64");
      return { content, encoding: "base64" };
    }
    return responses[key];
  }
  const hits = scanPrWorkflowsForReservedNames("o/r", 1, { ghJson });
  assert.equal(hits.length, 1);
  assert.equal(hits[0].path, ".github/workflows/ci.yml");
  assert.equal(hits[0].name, "risk");
});
