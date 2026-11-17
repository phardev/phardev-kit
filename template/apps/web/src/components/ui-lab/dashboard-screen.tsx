"use client";

import {
  Badge,
  Card,
  EmptyState,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from "@repo/ui";
import {
  DOSSIERS,
  KPIS,
  STATUS_BADGE,
  STATUS_LABELS,
  formatEuro,
} from "./fake-data.ts";
import { PrimaryAction, ScreenError, ScreenFrame, ScreenTitle } from "./screen-frame.tsx";
import type { ScreenProps } from "./screen-types.ts";

const RECENT = DOSSIERS.slice(0, 8);

function DashboardLoading() {
  return (
    <div className="ui-crossfade flex flex-col gap-4" aria-busy="true" data-testid="ui-lab-dashboard-loading">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24 w-full rounded-lg" />
        ))}
      </div>
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} className="h-9 w-full" />
      ))}
    </div>
  );
}

function DashboardReady() {
  return (
    <div className="ui-crossfade flex flex-col gap-4">
      <div className="ui-stagger-children grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="ui-lab-dashboard-kpis">
        {KPIS.map((kpi) => (
          <Card key={kpi.id} className="flex flex-col gap-1 p-4" data-testid={`ui-lab-kpi-${kpi.id}`}>
            <p className="text-sm text-foreground-muted">{kpi.label}</p>
            <p className="font-mono text-lg font-semibold text-foreground">{kpi.value}</p>
            <Badge variant={kpi.tone} size="sm" className="self-start">
              {kpi.delta}
            </Badge>
          </Card>
        ))}
      </div>

      <Table aria-label="Dossiers récents" data-testid="ui-lab-dashboard-table">
        <TableHeader>
          <TableRow>
            <TableHead className="h-8">Référence</TableHead>
            <TableHead className="h-8">Libellé</TableHead>
            <TableHead className="h-8">Responsable</TableHead>
            <TableHead className="h-8">Statut</TableHead>
            <TableHead className="h-8 text-right">Montant</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="ui-stagger-children">
          {RECENT.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="py-2 font-mono">{row.reference}</TableCell>
              <TableCell className="py-2">{row.libelle}</TableCell>
              <TableCell className="py-2">{row.responsable}</TableCell>
              <TableCell className="py-2">
                <Badge variant={STATUS_BADGE[row.statut]} size="sm" dot>
                  {STATUS_LABELS[row.statut]}
                </Badge>
              </TableCell>
              <TableCell className="py-2 text-right font-mono">{formatEuro(row.montant)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** Dashboard: 4 KPI cards + dense table. */
export function DashboardScreen({ state, onStateChange }: ScreenProps) {
  const { toast } = useToast();
  const title = "Pilotage";
  return (
    <ScreenFrame
      screen="dashboard"
      title={title}
      primaryAction={
        state === "ready" ? (
          <PrimaryAction
            label="Exporter"
            tooltip="Exporter les indicateurs (⌘K : toutes les actions)"
            data-testid="ui-lab-dashboard-primary"
            onClick={() => toast({ title: "Export prêt", variant: "success" })}
          />
        ) : null
      }
    >
      <ScreenTitle title={title} description="Indicateurs clés et dossiers récents." />
      {state === "loading" ? <DashboardLoading /> : null}
      {state === "empty" ? (
        <EmptyState
          title="Aucune donnée à afficher"
          description="Les indicateurs apparaîtront dès le premier dossier."
          actionLabel="Créer un dossier"
          onAction={() => onStateChange?.("ready")}
        />
      ) : null}
      {state === "error" ? (
        <ScreenError
          message="Les indicateurs n'ont pas pu être calculés."
          onRetry={() => onStateChange?.("ready")}
        />
      ) : null}
      {state === "ready" ? <DashboardReady /> : null}
    </ScreenFrame>
  );
}
