"use client";

import { SegmentedControl, Stepper } from "@repo/ui";
import type { UiLabDemoState } from "../use-ui-lab-demo-state.ts";

export function DemoSegmentedStepper({ demo }: { demo: UiLabDemoState }) {
  return (
    <div className="flex flex-wrap items-center gap-8">
      <SegmentedControl
        aria-label="Période"
        data-testid="ui-lab-segmented"
        value={demo.segment}
        onValueChange={demo.setSegment}
        options={[
          { value: "jour", label: "Jour", testId: "ui-lab-segmented-jour" },
          { value: "semaine", label: "Semaine", testId: "ui-lab-segmented-semaine" },
          { value: "mois", label: "Mois", testId: "ui-lab-segmented-mois" },
        ]}
      />
      <Stepper
        aria-label="Quantité"
        data-testid="ui-lab-stepper"
        value={demo.qty}
        onValueChange={demo.setQty}
        min={0}
        max={10}
      />
    </div>
  );
}