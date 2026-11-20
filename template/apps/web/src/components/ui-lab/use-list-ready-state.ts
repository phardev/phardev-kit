"use client";

import { useMemo } from "react";
import type { DossierRow } from "./fake-data.ts";
import { filterAndSortRows, paginateRows } from "./list-filtered-rows.ts";
import { pageSelectState } from "./list-utils.ts";
import { useListReadyFilters } from "./use-list-ready-filters.ts";

export function useListReadyState(created: DossierRow[]) {
  const filters = useListReadyFilters();
  const filtered = useMemo(
    () => filterAndSortRows(created, filters.chips, filters.search, filters.range, filters.sort),
    [created, filters.chips, filters.search, filters.range, filters.sort],
  );
  const pagination = paginateRows(filtered, filters.page);

  return {
    ...filters,
    filtered,
    ...pagination,
    allChecked: pageSelectState(pagination.pageIds, filters.selected),
  };
}