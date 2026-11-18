import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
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

test("template has no LOGIN PASSWORD and no password literals in db bootstrap", () => {
  const files = listFiles(templateRoot);
  /** @type {string[]} */
  const offenders = [];

  for (const file of files) {
    // Disposable harness may CREATE LOGIN roles at runtime (never in migrations).
    if (file.includes(`${join(".kit", "scripts", "db-test")}`)) continue;
    // Vendor / exposés : docs de skills (ex. Supabase) peuvent citer l'anti-pattern
    // « LOGIN PASSWORD » sans l'embarquer dans le bootstrap.
    if (file.includes(`${join(".kit", "skills")}`)) continue;
    if (file.includes(`${join(".cursor", "skills")}`)) continue;
    if (file.includes(`${join(".claude", "skills")}`)) continue;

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

  assert.deepEqual(offenders, []);
});
