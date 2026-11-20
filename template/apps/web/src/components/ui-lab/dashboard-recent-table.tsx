"use client";

import { Badge, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@repo/ui";
import { DOSSIERS, STATUS_BADGE, STATUS_LABELS, formatEuro } from "./fake-data.ts";

const RECENT = DOSSIERS.slice(0, 8);

export function DashboardRecentTable() {
  return (
    <Table aria-label="Dossiers récents" data-testid="ui-lab-dashboard-table">
      <TableHeader>
        <TableRow>
          <TableHead>Référence</TableHead>
          <TableHead>Libellé</TableHead>
          <TableHead>Responsable</TableHead>
          <TableHead>Statut</TableHead>
          <TableHead className="text-right">Montant</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody className="ui-stagger-children">
        {RECENT.map((row) => (
          <TableRow key={row.id}>
            <TableCell className="font-mono">{row.reference}</TableCell>
            <TableCell>{row.libelle}</TableCell>
            <TableCell>{row.responsable}</TableCell>
            <TableCell>
              <Badge variant={STATUS_BADGE[row.statut]} size="sm" dot>
                {STATUS_LABELS[row.statut]}
              </Badge>
            </TableCell>
            <TableCell className="text-right font-mono">{formatEuro(row.montant)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}