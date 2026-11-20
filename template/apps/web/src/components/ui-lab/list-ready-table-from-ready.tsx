"use client";

import type { DossierRow } from "./fake-data.ts";
import { ListReadyTable } from "./list-ready-table.tsx";
import type { ReturnTypeUseListReady } from "./use-list-ready.ts";

export function ListReadyTableFromReady({
  ready,
  openRow,
}: {
  ready: ReturnTypeUseListReady;
  openRow: (row: DossierRow) => void;
}) {
  return (
    <ListReadyTable
      rows={ready.rows}
      sort={ready.sort}
      selected={ready.selected}
      allChecked={ready.allChecked}
      onToggleSort={ready.toggleSort}
      onToggleAll={ready.toggleAll}
      onToggleRow={ready.toggleRow}
      onOpenRow={openRow}
    />
  );
}