"use client";

import { type DateRangeValue } from "@repo/ui";
import { ListFilterChips } from "./list-filter-chips.tsx";
import { ListFilterSearch } from "./list-filter-search.tsx";
import type { DossierStatus } from "./fake-data.ts";

export function ListFilterRow(props: {
  chips: DossierStatus[];
  search: string;
  range: DateRangeValue;
  onToggleChip: (status: DossierStatus) => void;
  onSearch: (value: string) => void;
  onRange: (next: DateRangeValue) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Filtres"
      data-testid="ui-lab-list-filters"
      className="flex flex-wrap items-end gap-4"
    >
      <ListFilterChips chips={props.chips} onToggleChip={props.onToggleChip} />
      <ListFilterSearch
        search={props.search}
        range={props.range}
        onSearch={props.onSearch}
        onRange={props.onRange}
      />
    </div>
  );
}