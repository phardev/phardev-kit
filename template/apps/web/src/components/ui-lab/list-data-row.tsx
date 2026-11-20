"use client";

import type { DossierRow } from "./fake-data.ts";
import { listDataRowHandlers } from "./list-data-row-handlers.ts";
import { ListDataRowMarkup } from "./list-data-row-markup.tsx";

export function ListDataRow({
  row,
  selected,
  onToggleRow,
  onOpenRow,
}: {
  row: DossierRow;
  selected: boolean;
  onToggleRow: (id: string, checked: boolean) => void;
  onOpenRow: (row: DossierRow) => void;
}) {
  const handlers = listDataRowHandlers(row, onOpenRow);
  return (
    <ListDataRowMarkup
      row={row}
      selected={selected}
      onToggleRow={onToggleRow}
      onOpenRow={onOpenRow}
      onRowClick={handlers.onRowClick}
      onRowKeyDown={handlers.onRowKeyDown}
    />
  );
}