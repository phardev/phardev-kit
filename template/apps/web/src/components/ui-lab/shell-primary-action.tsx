"use client";

import { useToast } from "@repo/ui";
import { PrimaryAction } from "./screen-frame.tsx";

export function ShellPrimaryAction() {
  const { toast } = useToast();
  return (
    <PrimaryAction
      label="Nouveau"
      tooltip="Créer un élément (⌘K : toutes les actions)"
      data-testid="ui-lab-shell-primary"
      onClick={() => toast({ title: "Élément créé", variant: "success" })}
    />
  );
}