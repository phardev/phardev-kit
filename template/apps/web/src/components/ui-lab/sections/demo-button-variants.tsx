"use client";

import { Button } from "@repo/ui";
import type { UiLabDemoState } from "../use-ui-lab-demo-state.ts";

export function DemoButtonVariants({ demo }: { demo: UiLabDemoState }) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button variant="primary">Primary</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="surface">Surface</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="destructive">Destructive</Button>
      <Button size="sm">Small</Button>
      <Button size="lg">Large</Button>
      <Button size="icon" aria-label="Info">
        i
      </Button>
      <Button disabled>Désactivé</Button>
      <Button loading={demo.saving} onClick={demo.fakeSave} data-testid="ui-lab-button-loading">
        {demo.saving ? "Enregistrement…" : "Enregistrer"}
      </Button>
      <Button loading variant="secondary" data-testid="ui-lab-button-loading-static">
        Chargement
      </Button>
    </div>
  );
}