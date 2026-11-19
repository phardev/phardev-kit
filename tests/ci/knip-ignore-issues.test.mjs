import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdirSync, rmSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import {
  knipIgnoreIssuesFromLock,
} from "../../scripts/build-kit-lock.mjs";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../..");
const knipPath = join(repoRoot, "template/knip.json");
const lockPath = join(repoRoot, "template/.kit/kit.lock");

test("knip ignoreIssues = fichiers packages/* du kit.lock (pas de globs packages/**)", () => {
  const lock = JSON.parse(readFileSync(lockPath, "utf8"));
  const expected = knipIgnoreIssuesFromLock(lock.files);
  const knip = JSON.parse(readFileSync(knipPath, "utf8"));

  assert.deepEqual(knip.ignoreIssues, expected);
  for (const key of Object.keys(knip.ignoreIssues)) {
    assert.ok(
      !key.includes("**"),
      `ignoreIssues ne doit pas contenir de glob: ${key}`,
    );
    assert.ok(key.startsWith("packages/"));
  }
  assert.equal(
    knip.ignoreIssues["packages/core/src/project/demo-ping.ts"],
    undefined,
    "exports métier hors lock doivent rester analysés",
  );
  // packages/db/src/schema/** hors lock → knip analyse ; reste du socle db = lock
  assert.equal(
    knip.ignoreIssues["packages/db/src/schema/index.ts"],
    undefined,
    "schéma projet hors lock doit rester analysé",
  );
  assert.ok(
    knip.ignoreIssues["packages/db/src/client.ts"],
    "socle db (hors schema/) du lock reste ignoré",
  );
  assert.ok(
    knip.ignoreIssues["packages/core/src/engine/parse.ts"],
    "fichiers engine du lock restent ignorés",
  );
});

test("export métier inutilisé hors fichiers kit → knip le signale", () => {
  const fixture = mkdtempSync(join(tmpdir(), "knip-probe-"));
  try {
    writeFileSync(
      join(fixture, "package.json"),
      JSON.stringify({
        name: "knip-probe",
        private: true,
        type: "module",
      }),
    );
    // ignoreIssues = seulement un fichier « kit » ; le project reste analysé
    writeFileSync(
      join(fixture, "knip.json"),
      JSON.stringify(
        {
          entry: ["packages/core/src/index.ts"],
          project: ["packages/core/src/**/*.ts"],
          ignoreIssues: {
            "packages/core/src/engine/locked.ts": [
              "exports",
              "types",
              "nsExports",
              "nsTypes",
            ],
          },
        },
        null,
        2,
      ),
    );
    mkdirSync(join(fixture, "packages/core/src/engine"), { recursive: true });
    mkdirSync(join(fixture, "packages/core/src/project"), { recursive: true });
    writeFileSync(
      join(fixture, "packages/core/src/index.ts"),
      `export { used } from "./project/used.ts";\n`,
    );
    writeFileSync(
      join(fixture, "packages/core/src/project/used.ts"),
      `export const used = 1;\n/** export métier hors kit — jamais importé */\nexport const unusedMetierExport = 42;\n`,
    );
    writeFileSync(
      join(fixture, "packages/core/src/engine/locked.ts"),
      `export const unusedButKitLocked = 1;\n`,
    );

    const r = spawnSync(
      "pnpm",
      [
        "dlx",
        "knip@6.46.0",
        "--no-config-hints",
        "--include",
        "exports",
        "--reporter",
        "json",
      ],
      {
        cwd: fixture,
        encoding: "utf8",
        env: { ...process.env, FORCE_COLOR: "0" },
      },
    );

    // knip exit 1 when issues found
    const out = `${r.stdout}\n${r.stderr}`;
    assert.ok(
      out.includes("unusedMetierExport") || out.includes("orphan.ts"),
      `knip doit signaler l'export métier inutilisé, got exit=${r.status} out=${out.slice(0, 2000)}`,
    );
    assert.ok(
      !out.includes("unusedButKitLocked"),
      `export kit.lock ignoré ne doit pas apparaître: ${out.slice(0, 2000)}`,
    );
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});
