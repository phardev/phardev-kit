"use client";

import { ListFilterRow } from "./list-filter-row.tsx";
import { ListFilterSummary } from "./list-filter-summary.tsx";
import type { ReturnTypeUseListReady } from "./use-list-ready.ts";

export function ListReadyFiltersPanel({ ready }: { ready: ReturnTypeUseListReady }) {
  return (
    <>
      <ListFilterRow
        chips={ready.chips}
        search={ready.search}
        range={ready.range}
        onToggleChip={ready.toggleChip}
        onSearch={ready.setSearchQuery}
        onRange={ready.setRangeQuery}
      />
      <ListFilterSummary filteredCount={ready.filtered.length} selectedCount={ready.selected.length} />
    </>
  );
}