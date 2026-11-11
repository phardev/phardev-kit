import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  createProjectFixture,
  destroyProjectFixture,
  initGitBase,
  runKitScript,
} from "./helpers/kit-lock-fixture.mjs";

test("import depuis docs/reference/ dans apps/ → échec", () => {
  const dir = createProjectFixture();
  try {
    writeFileSync(
      join(dir, "docs", "reference", "README.md"),
      "# ref\n",
      "utf8",
    );
    const base = initGitBase(dir);

    mkdirSync(join(dir, "apps", "web", "src"), { recursive: true });
    writeFileSync(
      join(dir, "apps", "web", "src", "bad.ts"),
      'import x from "../../docs/reference/proto-2026-01-01/ui";\n',
      "utf8",
    );

    const check = runKitScript(dir, "check-reference.mjs", [`--base=${base}`]);
    assert.notEqual(check.status, 0);
    assert.match(`${check.stdout}${check.stderr}`, /docs\/reference/);
  } finally {
    destroyProjectFixture(dir);
  }
});
