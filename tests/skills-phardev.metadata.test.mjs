import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { templateRoot } from "./helpers/kit-lock-fixture.mjs";

/**
 * @param {string} dir
 * @returns {boolean}
 */
function isDir(dir) {
  return existsSync(dir) && statSync(dir).isDirectory();
}

/**
 * @param {string} content
 * @returns {{ name: string | null, description: string | null }}
 */
function parseSkillFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return { name: null, description: null };
  const block = match[1];
  const nameMatch = block.match(/^name:\s*(.+)$/m);
  const descMatch = block.match(/^description:\s*(.+)$/m);
  let description = descMatch ? descMatch[1].trim() : null;
  if (description?.startsWith('"') && description.endsWith('"')) {
    description = description.slice(1, -1);
  }
  if (description?.startsWith("'") && description.endsWith("'")) {
    description = description.slice(1, -1);
  }
  return {
    name: nameMatch ? nameMatch[1].trim().replace(/^["']|["']$/g, "") : null,
    description,
  };
}

/**
 * @param {string} root
 * @returns {string[]}
 */
function listSkillDirs(root) {
  if (!isDir(root)) return [];
  return readdirSync(root, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
}

/**
 * @param {Map<string, { folder: string, abs: string, name: string | null, description: string | null }[]>} byFolder
 * @param {string} abs
 * @param {string} folder
 */
function pushSkill(byFolder, abs, folder) {
  const skillPath = join(abs, "SKILL.md");
  const fm = existsSync(skillPath)
    ? parseSkillFrontmatter(readFileSync(skillPath, "utf8"))
    : { name: null, description: null };
  byFolder.set(folder, [
    ...(byFolder.get(folder) ?? []),
    { folder, abs, ...fm },
  ]);
}

/**
 * Collecte name → entries pour pocock, phardev, vendor/*, skills/local, skills/kit.
 * @returns {Map<string, { folder: string, abs: string, name: string | null, description: string | null }[]>}
 */
function collectAllSkills() {
  /** @type {Map<string, { folder: string, abs: string, name: string | null, description: string | null }[]>} */
  const byFolder = new Map();
  const kitSkills = join(templateRoot, ".kit", "skills");

  for (const bucket of ["pocock", "phardev"]) {
    const bucketDir = join(kitSkills, bucket);
    for (const folder of listSkillDirs(bucketDir)) {
      pushSkill(byFolder, join(bucketDir, folder), folder);
    }
  }

  const vendorRoot = join(kitSkills, "vendor");
  for (const editor of listSkillDirs(vendorRoot)) {
    const editorDir = join(vendorRoot, editor);
    for (const folder of listSkillDirs(editorDir)) {
      pushSkill(byFolder, join(editorDir, folder), folder);
    }
  }

  const localRoot = join(templateRoot, "skills", "local");
  for (const folder of listSkillDirs(localRoot)) {
    pushSkill(byFolder, join(localRoot, folder), folder);
  }

  // Repo kit seulement (hors projets générés) — ex. Anthropic skill-creator
  const kitOnlyRoot = join(templateRoot, "..", "skills", "kit");
  for (const bucket of ["pocock", "phardev"]) {
    const bucketDir = join(kitOnlyRoot, bucket);
    for (const folder of listSkillDirs(bucketDir)) {
      pushSkill(byFolder, join(bucketDir, folder), folder);
    }
  }
  const kitOnlyVendor = join(kitOnlyRoot, "vendor");
  for (const editor of listSkillDirs(kitOnlyVendor)) {
    const editorDir = join(kitOnlyVendor, editor);
    for (const folder of listSkillDirs(editorDir)) {
      pushSkill(byFolder, join(editorDir, folder), folder);
    }
  }

  return byFolder;
}

const PHARDEV_EXPECTED = [
  "caveman",
  "scope-guard",
  "kit-proposal",
  "kit-harvest",
  "start-issue",
  "to-issues",
  "intake",
  "data-model",
  "recette",
  "client-report",
  "pre-audit",
  "pr-review",
  "prod-ready",
];

test("chaque skill Phardev Lot 2c a name + description non vides", () => {
  const phardevRoot = join(templateRoot, ".kit", "skills", "phardev");
  for (const folder of PHARDEV_EXPECTED) {
    const skillPath = join(phardevRoot, folder, "SKILL.md");
    assert.ok(existsSync(skillPath), `manquant: ${folder}/SKILL.md`);
    const fm = parseSkillFrontmatter(readFileSync(skillPath, "utf8"));
    assert.equal(fm.name, folder, `${folder}: name frontmatter ≠ dossier`);
    assert.ok(
      fm.description && fm.description.length > 20,
      `${folder}: description manquante ou trop courte`,
    );
  }
});

test("noms de skills uniques entre pocock/, phardev/, vendor/ et skills/local/", () => {
  const all = collectAllSkills();
  const collisions = [];
  for (const [folder, entries] of all) {
    if (entries.length > 1) {
      collisions.push(
        `${folder}: ${entries.map((e) => e.abs).join(" | ")}`,
      );
    }
  }
  assert.deepEqual(collisions, [], `collisions de noms:\n${collisions.join("\n")}`);

  for (const [, entries] of all) {
    for (const e of entries) {
      assert.ok(e.name, `name manquant dans ${e.abs}`);
      assert.ok(e.description, `description manquante dans ${e.abs}`);
      assert.equal(
        e.name,
        e.folder,
        `name "${e.name}" ≠ dossier "${e.folder}" (${e.abs})`,
      );
    }
  }
});

test("to-issues lit les titres depuis issue-body-sections.md (pas recopiés)", () => {
  const sectionsPath = join(
    templateRoot,
    ".kit",
    "rules",
    "issue-body-sections.md",
  );
  const toIssuesPath = join(
    templateRoot,
    ".kit",
    "skills",
    "phardev",
    "to-issues",
    "SKILL.md",
  );
  const sections = readFileSync(sectionsPath, "utf8");
  const toIssues = readFileSync(toIssuesPath, "utf8");

  const titles = [...sections.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
  assert.ok(titles.length >= 5, "issue-body-sections.md doit lister des titres");

  assert.match(
    toIssues,
    /issue-body-sections\.md/,
    "to-issues doit référencer issue-body-sections.md",
  );

  for (const title of titles) {
    const recopied = new RegExp(`^## ${title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m");
    assert.equal(
      recopied.test(toIssues),
      false,
      `to-issues ne doit pas recopier le titre « ## ${title} »`,
    );
  }
});
