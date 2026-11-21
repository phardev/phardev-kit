/**
 * Drizzle journal helpers — additive sync from migrations/*.sql (KIT-007).
 * Never drops existing entries (ApoTrade 0009+ safe on copier update).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/**
 * @param {string} migrationsDir
 * @returns {string[]} absolute paths, sorted by basename
 */
export function listMigrationSqlFiles(migrationsDir) {
  return readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .toSorted()
    .map((f) => join(migrationsDir, f));
}

/**
 * @param {string} migrationsDir
 * @returns {{ version: string, dialect: string, entries: object[] }}
 */
export function readJournal(migrationsDir) {
  const path = join(migrationsDir, "meta/_journal.json");
  if (!existsSync(path)) {
    return { version: "7", dialect: "postgresql", entries: [] };
  }
  return JSON.parse(readFileSync(path, "utf8"));
}

/**
 * Ensure every `*.sql` tag is in the journal; keep unknown tags; reorder by tag.
 * @param {string} migrationsDir
 * @returns {{ version: string, dialect: string, entries: object[] }}
 */
export function syncJournalFromSqlFiles(migrationsDir) {
  const files = listMigrationSqlFiles(migrationsDir);
  const journal = readJournal(migrationsDir);
  const byTag = new Map(
    (journal.entries ?? []).map((e) => [e.tag, e]),
  );
  let whenBase = 1700000000000;
  for (const abs of files) {
    const tag = abs.split(/[/\\]/).pop().replace(/\.sql$/, "");
    if (!byTag.has(tag)) {
      byTag.set(tag, {
        idx: 0,
        version: "7",
        when: whenBase + byTag.size,
        tag,
        breakpoints: true,
      });
    }
  }
  const entries = [...byTag.values()]
    .toSorted((a, b) => String(a.tag).localeCompare(String(b.tag)))
    .map((e, idx) => ({ ...e, idx }));
  const next = { version: "7", dialect: "postgresql", entries };
  const metaDir = join(migrationsDir, "meta");
  mkdirSync(metaDir, { recursive: true });
  writeFileSync(
    join(metaDir, "_journal.json"),
    `${JSON.stringify(next, null, 2)}\n`,
    "utf8",
  );
  return next;
}
