import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { test } from "node:test";
import { templateRoot } from "../helpers/db-test.mjs";

/**
 * @param {string} dir
 * @returns {string[]}
 */
function listFiles(dir) {
  /** @type {string[]} */
  const out = [];
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".git") continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...listFiles(full));
    else out.push(full);
  }
  return out;
}

/**
 * Noms de skills sous `.kit/skills/vendor/<éditeur>/<skill>/`.
 * @param {string} projectRoot
 * @returns {Set<string>}
 */
export function listVendorSkillNames(projectRoot) {
  /** @type {Set<string>} */
  const names = new Set();
  const vendorRoot = join(projectRoot, ".kit", "skills", "vendor");
  if (!existsSync(vendorRoot)) return names;
  for (const editor of readdirSync(vendorRoot, { withFileTypes: true })) {
    if (!editor.isDirectory()) continue;
    const editorDir = join(vendorRoot, editor.name);
    for (const skill of readdirSync(editorDir, { withFileTypes: true })) {
      if (skill.isDirectory()) names.add(skill.name);
    }
  }
  return names;
}

/**
 * Exception étroite : docs markdown vendor (et copies exposées des skills vendor).
 * Phardev / pocock / scripts / non-.md restent scannés.
 * @param {string} file
 * @param {string} projectRoot
 * @param {Set<string>} vendorSkillNames
 * @returns {boolean}
 */
export function isExemptVendorSkillMarkdown(file, projectRoot, vendorSkillNames) {
  const rel = relative(projectRoot, file).split("\\").join("/");
  if (!rel.endsWith(".md")) return false;

  if (rel.startsWith(".kit/skills/vendor/")) return true;

  const exposed = rel.match(/^\.(cursor|claude)\/skills\/([^/]+)\//);
  if (exposed && vendorSkillNames.has(exposed[2])) return true;

  return false;
}

/**
 * @param {string} projectRoot
 * @returns {string[]}
 */
export function collectPasswordOffenders(projectRoot) {
  const files = listFiles(projectRoot);
  const vendorSkillNames = listVendorSkillNames(projectRoot);
  /** @type {string[]} */
  const offenders = [];

  for (const file of files) {
    // Disposable harness may CREATE LOGIN roles at runtime (never in migrations).
    if (file.includes(`${join(".kit", "scripts", "db-test")}`)) continue;
    if (isExemptVendorSkillMarkdown(file, projectRoot, vendorSkillNames)) {
      continue;
    }

    const text = readFileSync(file, "utf8");
    if (/LOGIN\s+PASSWORD/i.test(text)) {
      offenders.push(`${file}: LOGIN PASSWORD`);
    }
    // Bootstrap / migrations must not embed passwords.
    if (
      file.includes(`${join("packages", "db")}`) &&
      /PASSWORD\s+'/i.test(text)
    ) {
      offenders.push(`${file}: PASSWORD '…'`);
    }
  }

  return offenders;
}

test("template has no LOGIN PASSWORD and no password literals in db bootstrap", () => {
  assert.deepEqual(collectPasswordOffenders(templateRoot), []);
});

test("LOGIN PASSWORD in a Phardev skill .md fails the scan", () => {
  const dir = mkdtempSync(join(tmpdir(), "pwd-scan-phardev-"));
  try {
    const leak = join(
      dir,
      ".kit",
      "skills",
      "phardev",
      "caveman",
      "leak.md",
    );
    mkdirSync(join(dir, ".kit", "skills", "phardev", "caveman"), {
      recursive: true,
    });
    writeFileSync(leak, "CREATE ROLE x LOGIN PASSWORD 'x';\n", "utf8");
    const offenders = collectPasswordOffenders(dir);
    assert.ok(
      offenders.some((o) => o.includes("leak.md") && o.includes("LOGIN PASSWORD")),
      `attendu fail sur phardev .md, got: ${JSON.stringify(offenders)}`,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("LOGIN PASSWORD in a non-.md under vendor/ fails the scan", () => {
  const dir = mkdtempSync(join(tmpdir(), "pwd-scan-vendor-"));
  try {
    const skillDir = join(
      dir,
      ".kit",
      "skills",
      "vendor",
      "vercel",
      "vercel-react-best-practices",
    );
    mkdirSync(skillDir, { recursive: true });
    writeFileSync(join(skillDir, "SKILL.md"), "# ok\n", "utf8");
    const leak = join(skillDir, "leak.sql");
    writeFileSync(leak, "CREATE ROLE x LOGIN PASSWORD 'x';\n", "utf8");
    const offenders = collectPasswordOffenders(dir);
    assert.ok(
      offenders.some((o) => o.includes("leak.sql") && o.includes("LOGIN PASSWORD")),
      `attendu fail sur vendor .sql, got: ${JSON.stringify(offenders)}`,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
