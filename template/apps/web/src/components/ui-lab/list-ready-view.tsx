"use client";

import type { DossierRow } from "./fake-data.ts";
import { ListReadyFiltersPanel } from "./list-ready-filters-panel.tsx";
import { ListReadyPagination } from "./list-ready-pagination.tsx";
import { ListReadyTableFromReady } from "./list-ready-table-from-ready.tsx";
import type { ReturnTypeUseListReady } from "./use-list-ready.ts";

export function ListReadyView({
  ready,
  openRow,
}: {
  ready: ReturnTypeUseListReady;
  openRow: (row: DossierRow) => void;
}) {
  return (
    <div className="ui-crossfade flex flex-col gap-6">
      <ListReadyFiltersPanel ready={ready} />
      <ListReadyTableFromReady ready={ready} openRow={openRow} />
      <ListReadyPagination current={ready.current} pageCount={ready.pageCount} onPage={ready.setPage} />
    </div>
  );
}