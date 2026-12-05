/**
 * Drizzle journal helpers — additive sync from migrations/*.sql (KIT-007).
 * Never drops existing entries (project 0009+ safe on copier update).
 * `when` values must stay strictly increasing by idx (#124 / 037).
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
 * Fail if `when` is not strictly increasing in idx order.
 * @param {{ when: number, tag?: string, idx?: number }[]} entries
 */
export function assertJournalWhenStrictlyIncreasing(entries) {
  for (let i = 1; i < entries.length; i++) {
    const prev = entries[i - 1];
    const cur = entries[i];
    if (cur.when <= prev.when) {
      throw new Error(
        `journal when must be strictly increasing by idx: ` +
          `idx ${i - 1} tag=${prev.tag ?? "?"} when=${prev.when} → ` +
          `idx ${i} tag=${cur.tag ?? "?"} when=${cur.when}. ` +
          `Fix when values (SQL hash unchanged) so each entry is > previous.`,
      );
    }
  }
}

/**
 * Bump `when` forward so entries are strictly increasing (preserves higher values).
 * @param {{ when: number, [k: string]: unknown }[]} entries
 * @returns {{ when: number, [k: string]: unknown }[]}
 */
export function ensureJournalWhenStrictlyIncreasing(entries) {
  let prev = Number.NEGATIVE_INFINITY;
  return entries.map((e) => {
    let when = Number(e.when);
    if (!(when > prev)) {
      when = prev + 1;
    }
    prev = when;
    return { ...e, when };
  });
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
  const whenBase = 1700000000000;
  for (const abs of files) {
    const tag = abs.split(/[/\\]/).pop().replace(/\.sql$/, "");
    if (!byTag.has(tag)) {
      byTag.set(tag, {
        idx: 0,
        version: "7",
        // Temporary; ensureJournalWhenStrictlyIncreasing bumps if needed
        // after tag sort (kit tags after high project whens).
        when: whenBase + byTag.size,
        tag,
        breakpoints: true,
      });
    }
  }
  const entries = ensureJournalWhenStrictlyIncreasing(
    [...byTag.values()]
      .toSorted((a, b) => String(a.tag).localeCompare(String(b.tag)))
      .map((e, idx) => ({ ...e, idx })),
  );
  assertJournalWhenStrictlyIncreasing(entries);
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
