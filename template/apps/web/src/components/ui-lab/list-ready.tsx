"use client";

import { useToast } from "@repo/ui";
import type { DossierRow } from "./fake-data.ts";
import { ListReadyView } from "./list-ready-view.tsx";
import { useListReady } from "./use-list-ready.ts";

export function ListReady({ created }: { created: DossierRow[] }) {
  const { toast } = useToast();
  const ready = useListReady(created);
  const openRow = (row: DossierRow) => {
    toast({ title: "Ouverture…", description: row.reference, variant: "success" });
  };

  return <ListReadyView ready={ready} openRow={openRow} />;
}