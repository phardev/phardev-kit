"use client";

import { TableBody } from "@repo/ui";
import type { DossierRow } from "./fake-data.ts";
import { ListDataRow } from "./list-data-row.tsx";
import { ListTableEmpty } from "./list-table-empty.tsx";

export function ListTableBody({
  rows,
  selected,
  onToggleRow,
  onOpenRow,
}: {
  rows: DossierRow[];
  selected: string[];
  onToggleRow: (id: string, checked: boolean) => void;
  onOpenRow: (row: DossierRow) => void;
}) {
  if (rows.length === 0) return <ListTableEmpty />;
  return (
    <TableBody className="ui-stagger-children">
      {rows.map((row) => (
        <ListDataRow
          key={row.id}
          row={row}
          selected={selected.includes(row.id)}
          onToggleRow={onToggleRow}
          onOpenRow={onOpenRow}
        />
      ))}
    </TableBody>
  );
}