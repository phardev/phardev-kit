"use client";

import { Checkbox, TableCell } from "@repo/ui";
import type { DossierRow } from "./fake-data.ts";

export function ListDataRowCheckbox({
  row,
  selected,
  onToggleRow,
}: {
  row: DossierRow;
  selected: boolean;
  onToggleRow: (id: string, checked: boolean) => void;
}) {
  return (
    <TableCell className="w-10" onClick={(e) => e.stopPropagation()}>
      <Checkbox
        aria-label={`Sélectionner ${row.reference}`}
        checked={selected}
        onCheckedChange={(v) => onToggleRow(row.id, v === true)}
      />
    </TableCell>
  );
}