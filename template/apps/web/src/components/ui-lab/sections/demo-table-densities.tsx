"use client";

import { Badge, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@repo/ui";

export function DemoTableDensities() {
  return (
    <div className="grid gap-8 xl:grid-cols-2" data-testid="ui-lab-table-densities">
      {(["comfortable", "compact"] as const).map((density) => (
        <DemoTableDensity key={density} density={density} />
      ))}
    </div>
  );
}

function DemoTableDensity({ density }: { density: "comfortable" | "compact" }) {
  const label = density === "comfortable" ? "Confortable (défaut)" : "Compact (opt-in)";
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium text-foreground-muted">{label}</p>
      <Table
        aria-label={`Exemple ${density === "comfortable" ? "confortable" : "compact"}`}
        density={density}
        data-testid={`ui-lab-table-${density}`}
      >
        <TableHeader>
          <TableRow>
            <TableHead>Nom</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead>Montant</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <DemoTableSampleRows />
        </TableBody>
      </Table>
    </div>
  );
}

function DemoTableSampleRows() {
  return (
    <>
      <TableRow>
        <TableCell>Facture 001</TableCell>
        <TableCell>
          <Badge variant="success" dot>
            Payée
          </Badge>
        </TableCell>
        <TableCell className="font-mono">120,00 €</TableCell>
      </TableRow>
      <TableRow>
        <TableCell>Facture 002</TableCell>
        <TableCell>
          <Badge variant="warning" dot>
            En attente
          </Badge>
        </TableCell>
        <TableCell className="font-mono">48,50 €</TableCell>
      </TableRow>
    </>
  );
}