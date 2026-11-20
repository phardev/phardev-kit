"use client";

import { TableRow } from "@repo/ui";
import type { KeyboardEvent } from "react";
import type { DossierRow } from "./fake-data.ts";
import { ListDataRowCheckbox } from "./list-data-row-checkbox.tsx";
import { ListReadyRowCells } from "./list-ready-row-cells.tsx";
import { ListRowOpenCell } from "./list-ready-row-open.tsx";

const ROW_CLASS =
  "group/row cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50";

export function ListDataRowMarkup({
  row,
  selected,
  onToggleRow,
  onOpenRow,
  onRowClick,
  onRowKeyDown,
}: {
  row: DossierRow;
  selected: boolean;
  onToggleRow: (id: string, checked: boolean) => void;
  onOpenRow: (row: DossierRow) => void;
  onRowClick: () => void;
  onRowKeyDown: (event: KeyboardEvent<HTMLTableRowElement>) => void;
}) {
  return (
    <TableRow
      data-testid="ui-lab-list-row"
      tabIndex={0}
      aria-label={`Dossier ${row.reference}`}
      onClick={onRowClick}
      onKeyDown={onRowKeyDown}
      className={ROW_CLASS}
    >
      <ListDataRowCheckbox row={row} selected={selected} onToggleRow={onToggleRow} />
      <ListReadyRowCells row={row} />
      <ListRowOpenCell row={row} onOpenRow={onOpenRow} />
    </TableRow>
  );
}