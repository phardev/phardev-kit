"use client";

import { EmptyState, Skeleton } from "@repo/ui";
import { ShellKpiCards } from "./shell-kpi-cards.tsx";
import { ScreenError } from "./screen-frame.tsx";
import type { ScreenProps } from "./screen-types.ts";

function ShellLoadingGrid() {
  return (
    <div className="grid gap-6 md:grid-cols-2" aria-busy="true">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-36 w-full rounded-2xl" />
      ))}
    </div>
  );
}

export function ShellContent({ state, onStateChange }: ScreenProps) {
  if (state === "loading") return <ShellLoadingGrid />;
  if (state === "empty") {
    return (
      <EmptyState
        title="Aucune section configurée"
        description="Ajoutez votre première section pour remplir la coquille."
        actionLabel="Ajouter une section"
        onAction={() => onStateChange?.("ready")}
      />
    );
  }
  if (state === "error") {
    return (
      <ScreenError
        message="Impossible de charger la coquille d'application."
        onRetry={() => onStateChange?.("ready")}
      />
    );
  }
  return <ShellKpiCards />;
}