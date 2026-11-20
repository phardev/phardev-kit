import { DOSSIERS, type DossierRow, type DossierStatus } from "./fake-data.ts";
import { PAGE_SIZE, compare, normalize, type SortDir, type SortKey } from "./list-utils.ts";
import type { DateRangeValue } from "@repo/ui";

export function filterAndSortRows(
  created: DossierRow[],
  chips: DossierStatus[],
  search: string,
  range: DateRangeValue,
  sort: { key: SortKey; dir: SortDir },
): DossierRow[] {
  const q = normalize(search.trim());
  const rows = [...created, ...DOSSIERS].filter(
    (row) =>
      (chips.length === 0 || chips.includes(row.statut)) &&
      (!q || normalize(`${row.reference} ${row.libelle}`).includes(q)) &&
      (!range.from || row.date >= range.from) &&
      (!range.to || row.date <= range.to),
  );
  const factor = sort.dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => factor * compare(a, b, sort.key));
}

export function paginateRows(filtered: DossierRow[], page: number) {
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const pageIds = rows.map((r) => r.id);
  return { pageCount, current, rows, pageIds };
}