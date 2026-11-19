"use client";

import { Button, TableCell, cn } from "@repo/ui";
import type { DossierRow } from "./fake-data.ts";

export function ListRowOpenCell({
  row,
  onOpenRow,
}: {
  row: DossierRow;
  onOpenRow: (row: DossierRow) => void;
}) {
  return (
    <TableCell className="py-3 text-right" onClick={(event) => event.stopPropagation()}>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-label={`Ouvrir ${row.reference}`}
        data-testid="ui-lab-list-row-open"
        onClick={() => onOpenRow(row)}
        className={cn(
          "opacity-0 group-hover/row:opacity-100 group-focus-within/row:opacity-100 focus-visible:opacity-100",
          "max-md:opacity-100 [@media(hover:none)]:opacity-100",
        )}
      >
        Ouvrir
      </Button>
    </TableCell>
  );
}