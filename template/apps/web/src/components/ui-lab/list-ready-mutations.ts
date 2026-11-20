import type { DateRangeValue } from "@repo/ui";
import type { Dispatch, SetStateAction } from "react";
import type { DossierStatus } from "./fake-data.ts";
import type { SortKey } from "./list-utils.ts";

export function toggleChipStatus(
  setChips: Dispatch<SetStateAction<DossierStatus[]>>,
  setPage: Dispatch<SetStateAction<number>>,
  status: DossierStatus,
) {
  setChips((c) => (c.includes(status) ? c.filter((s) => s !== status) : [...c, status]));
  setPage(1);
}

export function toggleSortKey(
  setSort: Dispatch<SetStateAction<{ key: SortKey; dir: "asc" | "desc" }>>,
  key: SortKey,
) {
  setSort((s) => ({ key, dir: s.key === key && s.dir === "asc" ? "desc" : "asc" }));
}

export function toggleAllOnPage(
  setSelected: Dispatch<SetStateAction<string[]>>,
  pageIds: string[],
  checked: boolean,
) {
  setSelected((s) =>
    checked ? [...new Set([...s, ...pageIds])] : s.filter((id) => !pageIds.includes(id)),
  );
}

export function resetPagedQuery(
  setter: Dispatch<SetStateAction<string>> | Dispatch<SetStateAction<DateRangeValue>>,
  setPage: Dispatch<SetStateAction<number>>,
  value: string | DateRangeValue,
) {
  (setter as Dispatch<SetStateAction<string | DateRangeValue>>)(value);
  setPage(1);
}