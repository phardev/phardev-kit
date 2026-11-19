import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  collectShellFiles,
  findEvalOnEnv,
  isShellEntrypoint,
} from "../../template/.kit/scripts/ci/shell-eval.mjs";

test("détecte eval sur $VAR", () => {
  const hits = findEvalOnEnv('eval "$CMD"\n', "scripts/x.sh");
  assert.ok(hits.length >= 1);
});

test("ignore commentaires", () => {
  const hits = findEvalOnEnv('# eval "$CMD"\necho ok\n', "scripts/x.sh");
  assert.equal(hits.length, 0);
});

test("isShellEntrypoint : extension .sh", () => {
  assert.equal(isShellEntrypoint("deploy.sh", "/tmp/deploy.sh"), true);
});

test("isShellEntrypoint : shebang bash sans extension", () => {
  const dir = mkdtempSync(join(tmpdir(), "shell-eval-"));
  try {
    const abs = join(dir, "entrypoint");
    writeFileSync(abs, "#!/usr/bin/env bash\necho ok\n");
    assert.equal(isShellEntrypoint("entrypoint", abs), true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("isShellEntrypoint : shebang node ignoré", () => {
  const dir = mkdtempSync(join(tmpdir(), "shell-eval-"));
  try {
    const abs = join(dir, "run");
    writeFileSync(abs, "#!/usr/bin/env node\nconsole.log(1)\n");
    assert.equal(isShellEntrypoint("run", abs), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("isShellEntrypoint : .mjs sans lecture shebang", () => {
  assert.equal(isShellEntrypoint("shell-eval.mjs", "/tmp/shell-eval.mjs"), false);
});

test("collectShellFiles : .sh + shebang sans extension, ignore node_modules", () => {
  const dir = mkdtempSync(join(tmpdir(), "shell-eval-"));
  try {
    writeFileSync(join(dir, "a.sh"), "#!/bin/sh\necho a\n");
    writeFileSync(join(dir, "bin-entry"), "#!/usr/bin/env bash\necho b\n");
    writeFileSync(join(dir, "app.mjs"), "#!/usr/bin/env node\n");
    mkdirSync(join(dir, "node_modules"));
    writeFileSync(join(dir, "node_modules", "x.sh"), "#!/bin/sh\necho x\n");
    const files = collectShellFiles(dir).map((p) => p.slice(dir.length + 1)).sort();
    assert.deepEqual(files, ["a.sh", "bin-entry"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
