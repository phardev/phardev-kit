"use client";

import type { DossierRow } from "./fake-data.ts";
import {
  resetPagedQuery,
  toggleAllOnPage,
  toggleChipStatus,
  toggleSortKey,
} from "./list-ready-mutations.ts";
import { useListReadyState } from "./use-list-ready-state.ts";
import type { SortKey } from "./list-utils.ts";
import type { DossierStatus } from "./fake-data.ts";

export type ReturnTypeUseListReady = ReturnType<typeof useListReady>;

export function useListReady(created: DossierRow[]) {
  const s = useListReadyState(created);

  return {
    chips: s.chips,
    search: s.search,
    range: s.range,
    sort: s.sort,
    current: s.current,
    pageCount: s.pageCount,
    rows: s.rows,
    filtered: s.filtered,
    selected: s.selected,
    allChecked: s.allChecked,
    toggleChip: (status: DossierStatus) => toggleChipStatus(s.setChips, s.setPage, status),
    toggleSort: (key: SortKey) => toggleSortKey(s.setSort, key),
    toggleAll: (checked: boolean) => toggleAllOnPage(s.setSelected, s.pageIds, checked),
    toggleRow: (id: string, checked: boolean) => {
      s.setSelected((prev) => (checked ? [...prev, id] : prev.filter((x) => x !== id)));
    },
    setSearchQuery: (value: string) => resetPagedQuery(s.setSearch, s.setPage, value),
    setRangeQuery: (next: Parameters<typeof resetPagedQuery>[2]) =>
      resetPagedQuery(s.setRange, s.setPage, next),
    setPage: s.setPage,
  };
}