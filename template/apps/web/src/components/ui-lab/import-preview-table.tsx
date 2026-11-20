"use client";

import { Badge, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@repo/ui";
import type { ImportRow } from "./fake-data.ts";

export function PreviewTable({ rows, label }: { rows: ImportRow[]; label: string }) {
  return (
    <Table aria-label={label} data-testid="ui-lab-import-preview">
      <TableHeader>
        <TableRow>
          <TableHead>Ligne</TableHead>
          <TableHead>Référence</TableHead>
          <TableHead>Libellé</TableHead>
          <TableHead className="text-right">Montant</TableHead>
          <TableHead>Contrôle</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody className="ui-stagger-children">
        {rows.map((row) => (
          <ImportPreviewRow key={row.ligne} row={row} />
        ))}
      </TableBody>
    </Table>
  );
}

function ImportPreviewRow({ row }: { row: ImportRow }) {
  return (
    <TableRow
      data-testid={row.erreur ? "ui-lab-import-row-error" : "ui-lab-import-row"}
      className={row.erreur ? "bg-destructive-muted hover:bg-destructive-muted" : undefined}
    >
      <TableCell className="font-mono">{row.ligne}</TableCell>
      <TableCell className="font-mono">{row.reference || "—"}</TableCell>
      <TableCell>{row.libelle}</TableCell>
      <TableCell className="text-right font-mono">{row.montant}</TableCell>
      <TableCell>
        {row.erreur ? (
          <Badge variant="destructive" dot>
            {row.erreur}
          </Badge>
        ) : (
          <Badge variant="success" dot>
            Valide
          </Badge>
        )}
      </TableCell>
    </TableRow>
  );
}