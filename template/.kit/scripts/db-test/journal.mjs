/**
 * Drizzle journal helpers — additive sync from migrations/*.sql (KIT-007).
 * Never drops existing entries (project 0009+ safe on copier update).
 * `when` values must stay strictly increasing by idx (#124 / 037).
 * Existing non-monotone journals fail closed — no silent rewrite.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const WHEN_BASE = 1700000000000;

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
          `Fix when values (SQL hash unchanged) so each entry is > previous. ` +
          `db:migrate / sync refuse to rewrite a non-monotone journal.`,
      );
    }
  }
}

/**
 * Assign `when` for newly added tags only (existing tags keep their when).
 * Fails if a new tag cannot fit without breaking monotone against existing entries.
 *
 * @param {{ when: number, tag: string, [k: string]: unknown }[]} sorted
 * @param {Set<string>} newTags
 */
export function assignWhenForNewJournalTags(sorted, newTags) {
  let prevWhen = Number.NEGATIVE_INFINITY;
  /** @type {{ when: number, tag: string, [k: string]: unknown }[]} */
  const out = [];
  for (let i = 0; i < sorted.length; i++) {
    const e = sorted[i];
    if (!newTags.has(e.tag)) {
      out.push(e);
      prevWhen = Number(e.when);
      continue;
    }
    let nextExistingWhen = Number.POSITIVE_INFINITY;
    for (let j = i + 1; j < sorted.length; j++) {
      if (!newTags.has(sorted[j].tag)) {
        nextExistingWhen = Number(sorted[j].when);
        break;
      }
    }
    let when = Math.max(WHEN_BASE + i, prevWhen + 1);
    if (when >= nextExistingWhen) {
      when = prevWhen + 1;
    }
    if (!(when > prevWhen) || !(when < nextExistingWhen)) {
      throw new Error(
        `journal when: cannot add tag ${e.tag} without breaking strictly ` +
          `increasing when (prev=${prevWhen}, nextExisting=${nextExistingWhen}). ` +
          `Fix existing when values first, then re-run db:migrate.`,
      );
    }
    out.push({ ...e, when });
    prevWhen = when;
  }
  return out;
}

/**
 * Ensure every `*.sql` tag is in the journal; keep unknown tags; reorder by tag.
 * Refuses to write if the existing journal (or the result) is non-monotone.
 * @param {string} migrationsDir
 * @returns {{ version: string, dialect: string, entries: object[] }}
 */
export function syncJournalFromSqlFiles(migrationsDir) {
  const files = listMigrationSqlFiles(migrationsDir);
  const journal = readJournal(migrationsDir);
  const existing = [...(journal.entries ?? [])];

  // Fail closed BEFORE any rewrite if existing entries are already broken.
  const existingSorted = existing
    .toSorted((a, b) => String(a.tag).localeCompare(String(b.tag)))
    .map((e, idx) => ({ ...e, idx }));
  assertJournalWhenStrictlyIncreasing(existingSorted);

  const byTag = new Map(existing.map((e) => [e.tag, e]));
  /** @type {Set<string>} */
  const newTags = new Set();
  for (const abs of files) {
    const tag = abs.split(/[/\\]/).pop().replace(/\.sql$/, "");
    if (!byTag.has(tag)) {
      newTags.add(tag);
      byTag.set(tag, {
        idx: 0,
        version: "7",
        when: WHEN_BASE,
        tag,
        breakpoints: true,
      });
    }
  }

  const sorted = [...byTag.values()]
    .toSorted((a, b) => String(a.tag).localeCompare(String(b.tag)))
    .map((e, idx) => ({ ...e, idx }));

  const withNewWhen =
    newTags.size > 0 ? assignWhenForNewJournalTags(sorted, newTags) : sorted;
  const entries = withNewWhen.map((e, idx) => ({ ...e, idx }));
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
