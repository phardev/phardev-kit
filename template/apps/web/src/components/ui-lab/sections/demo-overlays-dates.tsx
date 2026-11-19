"use client";

import { LabSection } from "../lab-section.tsx";
import type { UiLabDemoState } from "../use-ui-lab-demo-state.ts";
import { DemoDateFields } from "./demo-date-fields.tsx";
import { DemoOverlayRow } from "./demo-overlay-row.tsx";

export function DemoOverlaysDates({ demo }: { demo: UiLabDemoState }) {
  return (
    <>
      <LabSection title="Menu, popover, dialog">
        <DemoOverlayRow demo={demo} />
      </LabSection>
      <LabSection title="Dates">
        <DemoDateFields demo={demo} />
      </LabSection>
    </>
  );
}