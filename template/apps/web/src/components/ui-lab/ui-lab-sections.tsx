"use client";

import { DemoButtonsFields } from "./sections/demo-buttons-fields.tsx";
import { DemoDataDisplay } from "./sections/demo-data-display.tsx";
import { DemoOverlaysDates } from "./sections/demo-overlays-dates.tsx";
import { DemoTogglesPickers } from "./sections/demo-toggles-pickers.tsx";
import { useUiLabDemoState } from "./use-ui-lab-demo-state.ts";

/** Showcase for every @repo/ui component. Real Radix overlays for CSP checks (ADR-0029). */
export function UiLabSections() {
  const demo = useUiLabDemoState();
  return (
    <div className="flex flex-col gap-12">
      <DemoButtonsFields demo={demo} />
      <DemoTogglesPickers demo={demo} />
      <DemoOverlaysDates demo={demo} />
      <DemoDataDisplay demo={demo} />
    </div>
  );
}