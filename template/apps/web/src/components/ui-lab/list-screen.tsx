"use client";

import { EmptyState, Skeleton, useToast } from "@repo/ui";
import { useState } from "react";
import type { DossierRow } from "./fake-data.ts";
import { buildNewDossier } from "./list-create-dossier.ts";
import { ListReady } from "./list-ready.tsx";
import { PrimaryAction, ScreenError, ScreenFrame, ScreenTitle } from "./screen-frame.tsx";
import type { ScreenProps } from "./screen-types.ts";

function ListLoading() {
  return (
    <div className="ui-crossfade flex flex-col gap-4" aria-busy="true" data-testid="ui-lab-list-loading">
      <Skeleton className="h-12 w-full rounded-full" />
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-2xl" />
      ))}
    </div>
  );
}

function ListBody({ state, onStateChange, created }: ScreenProps & { created: DossierRow[] }) {
  if (state === "loading") return <ListLoading />;
  if (state === "empty") {
    return (
      <EmptyState
        title="Aucun dossier"
        description="Créez votre premier dossier pour alimenter la liste."
        actionLabel="Créer un dossier"
        onAction={() => onStateChange?.("ready")}
      />
    );
  }
  if (state === "error") {
    return (
      <ScreenError
        message="Le chargement des dossiers a échoué."
        onRetry={() => onStateChange?.("ready")}
      />
    );
  }
  if (state === "ready") return <ListReady created={created} />;
  return null;
}

/** Paginated list (airy, comfortable rows — compact density lives in the components lab). */
export function ListScreen({ state, onStateChange }: ScreenProps) {
  const { toast } = useToast();
  const title = "Dossiers";
  const [created, setCreated] = useState<DossierRow[]>([]);

  function createDossier() {
    const n = created.length + 1;
    setCreated((list) => [buildNewDossier(n), ...list]);
    toast({ title: "Dossier créé", variant: "success" });
  }

  const primary =
    state === "ready" ? (
      <PrimaryAction
        label="Nouveau dossier"
        tooltip="Créer un dossier (⌘K : toutes les actions)"
        data-testid="ui-lab-list-primary"
        onClick={createDossier}
      />
    ) : null;

  return (
    <ScreenFrame screen="list" title={title} primaryAction={primary}>
      <ScreenTitle title={title} description="Liste paginée avec filtres, tri et sélection." />
      <ListBody state={state} onStateChange={onStateChange} created={created} />
    </ScreenFrame>
  );
}