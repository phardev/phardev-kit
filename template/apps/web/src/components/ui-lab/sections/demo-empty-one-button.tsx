"use client";

import { EmptyState, OneButton } from "@repo/ui";
import type { UiLabDemoState } from "../use-ui-lab-demo-state.ts";

export function DemoEmptyOneButton({ demo }: { demo: UiLabDemoState }) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <EmptyState
        title="Aucun élément"
        description="Créez votre premier élément pour commencer."
        actionLabel="Créer"
        onAction={() => demo.setOneButtonState("success")}
      />
      <OneButton
        state={demo.oneButtonState}
        title="Action unique"
        description="Pattern one-button (4 états)."
        actionLabel="Lancer"
        onAction={() => demo.setOneButtonState("loading")}
      />
    </div>
  );
}