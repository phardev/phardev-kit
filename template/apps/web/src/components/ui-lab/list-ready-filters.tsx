"use client";

import { type DateRangeValue } from "@repo/ui";
import { ListFilterRow } from "./list-filter-row.tsx";
import { ListFilterSummary } from "./list-filter-summary.tsx";
import type { DossierStatus } from "./fake-data.ts";

export function ListReadyFilters(props: {
  chips: DossierStatus[];
  search: string;
  range: DateRangeValue;
  onToggleChip: (status: DossierStatus) => void;
  onSearch: (value: string) => void;
  onRange: (next: DateRangeValue) => void;
  filteredCount: number;
  selectedCount: number;
}) {
  return (
    <>
      <ListFilterRow
        chips={props.chips}
        search={props.search}
        range={props.range}
        onToggleChip={props.onToggleChip}
        onSearch={props.onSearch}
        onRange={props.onRange}
      />
      <ListFilterSummary filteredCount={props.filteredCount} selectedCount={props.selectedCount} />
    </>
  );
}