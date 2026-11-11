#!/usr/bin/env node
/**
 * Les titres de `.kit/rules/issue-body-sections.md` et les labels de
 * `.github/ISSUE_TEMPLATE/task.yml` doivent être identiques et dans le même ordre.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "../..");

/**
 * @param {string} md
 * @returns {string[]}
 */
export function parseSectionTitles(md) {
  /** @type {string[]} */
  const titles = [];
  for (const line of md.split(/\r?\n/)) {
    const m = /^##\s+(.+?)\s*$/.exec(line);
    if (m) titles.push(m[1]);
  }
  return titles;
}

/**
 * Labels des champs du formulaire (ordre d'apparition).
 * @param {string} yaml
 * @returns {string[]}
 */
export function parseIssueFormLabels(yaml) {
  /** @type {string[]} */
  const labels = [];
  for (const line of yaml.split(/\r?\n/)) {
    const m = /^\s+label:\s*(.+?)\s*$/.exec(line);
    if (!m) continue;
    let value = m[1].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    labels.push(value);
  }
  return labels;
}

function main() {
  const sectionsPath = join(
    projectRoot,
    ".kit",
    "rules",
    "issue-body-sections.md",
  );
  const formPath = join(
    projectRoot,
    ".github",
    "ISSUE_TEMPLATE",
    "task.yml",
  );

  if (!existsSync(sectionsPath) || !existsSync(formPath)) {
    console.error("check-issue-sections: fichiers manquants");
    process.exit(1);
  }

  const titles = parseSectionTitles(readFileSync(sectionsPath, "utf8"));
  const labels = parseIssueFormLabels(readFileSync(formPath, "utf8"));

  if (titles.length === 0) {
    console.error("check-issue-sections: aucun titre ## dans issue-body-sections.md");
    process.exit(1);
  }

  let failed = false;
  if (titles.length !== labels.length) {
    console.error(
      `check-issue-sections: longueur différente (sections=${titles.length}, labels=${labels.length})`,
    );
    failed = true;
  }

  const n = Math.max(titles.length, labels.length);
  for (let i = 0; i < n; i++) {
    if (titles[i] !== labels[i]) {
      console.error(
        `check-issue-sections: écart à l'index ${i}: section=${JSON.stringify(titles[i])} label=${JSON.stringify(labels[i])}`,
      );
      failed = true;
    }
  }

  if (failed) {
    process.exit(1);
  }
  console.log("check-issue-sections OK");
}

main();
