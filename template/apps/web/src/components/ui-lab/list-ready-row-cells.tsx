"use client";

import { Badge, TableCell } from "@repo/ui";
import { STATUS_BADGE, STATUS_LABELS, formatEuro, type DossierRow } from "./fake-data.ts";

export function ListReadyRowCells({ row }: { row: DossierRow }) {
  return (
    <>
      <TableCell className="font-mono">{row.reference}</TableCell>
      <TableCell>{row.libelle}</TableCell>
      <TableCell>
        <Badge variant={STATUS_BADGE[row.statut]} dot>
          {STATUS_LABELS[row.statut]}
        </Badge>
      </TableCell>
      <TableCell className="font-mono">{row.date}</TableCell>
      <TableCell className="text-right font-mono">{formatEuro(row.montant)}</TableCell>
    </>
  );
}