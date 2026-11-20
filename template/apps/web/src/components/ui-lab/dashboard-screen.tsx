"use client";

import { EmptyState, Skeleton, useToast } from "@repo/ui";
import { DashboardReady } from "./dashboard-ready.tsx";
import { PrimaryAction, ScreenError, ScreenFrame, ScreenTitle } from "./screen-frame.tsx";
import type { ScreenProps } from "./screen-types.ts";

function DashboardLoading() {
  return (
    <div className="ui-crossfade flex flex-col gap-6" aria-busy="true" data-testid="ui-lab-dashboard-loading">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-2xl" />
        ))}
      </div>
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} className="h-14 w-full rounded-2xl" />
      ))}
    </div>
  );
}

function DashboardBody({ state, onStateChange }: ScreenProps) {
  if (state === "loading") return <DashboardLoading />;
  if (state === "empty") {
    return (
      <EmptyState
        title="Aucune donnée à afficher"
        description="Les indicateurs apparaîtront dès le premier dossier."
        actionLabel="Créer un dossier"
        onAction={() => onStateChange?.("ready")}
      />
    );
  }
  if (state === "error") {
    return (
      <ScreenError
        message="Les indicateurs n'ont pas pu être calculés."
        onRetry={() => onStateChange?.("ready")}
      />
    );
  }
  if (state === "ready") return <DashboardReady />;
  return null;
}

/** Dashboard: 4 airy KPI cards + comfortable table. */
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
      <DashboardBody state={state} onStateChange={onStateChange} />
    </ScreenFrame>
  );
}