"use client";

import { TableBody, TableCell, TableRow } from "@repo/ui";
import { COLUMNS } from "./list-utils.ts";

export function ListTableEmpty() {
  return (
    <TableBody>
      <TableRow>
        <TableCell colSpan={COLUMNS.length + 2} className="py-16 text-center text-foreground-muted">
          Aucun dossier ne correspond aux filtres.
        </TableCell>
      </TableRow>
    </TableBody>
  );
}