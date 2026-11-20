import type { KeyboardEvent } from "react";
import type { DossierRow } from "./fake-data.ts";

export function listDataRowHandlers(row: DossierRow, onOpenRow: (row: DossierRow) => void) {
  return {
    onRowClick: () => onOpenRow(row),
    onRowKeyDown: (event: KeyboardEvent<HTMLTableRowElement>) => {
      if (event.key === "Enter" && event.target === event.currentTarget) {
        event.preventDefault();
        onOpenRow(row);
      }
    },
  };
}